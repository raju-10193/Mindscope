/**
 * Restaurant Tool
 *
 * Finds healthy restaurants nearby using Google Places API.
 * Helps users find mood-supportive meal options when:
 * - Cooking feels too overwhelming
 * - They want to get out of the house
 * - They need social connection through dining
 *
 * Uses Google Places API (https://developers.google.com/maps/documentation/places)
 */

const axios = require('axios');

class RestaurantTool {
  constructor() {
    this.name = 'restaurant';
    this.apiKey = process.env.GOOGLE_PLACES_API_KEY;
    this.baseUrl = 'https://maps.googleapis.com/maps/api/place';

    // Cache for reducing API calls
    this.cache = new Map();
    this.cacheTimeout = 15 * 60 * 1000; // 15 minutes

    // Health-focused search terms
    this.healthyKeywords = [
      'healthy food',
      'salad',
      'vegetarian',
      'vegan',
      'organic',
      'fresh',
      'whole foods',
      'mediterranean',
      'poke',
      'smoothie',
      'juice bar'
    ];

    // Comfort food for emotional eating (acknowledge this need)
    this.comfortKeywords = [
      'soup',
      'comfort food',
      'home cooking',
      'cafe',
      'bakery',
      'tea house'
    ];

    // Low-effort options when energy is very low
    this.lowEffortKeywords = [
      'takeout',
      'delivery',
      'quick service',
      'fast casual'
    ];
  }

  /**
   * Get Gemini function declaration schema
   */
  static getSchema() {
    return {
      description: 'Find healthy restaurants nearby using Google Places API',
      functions: [
        {
          name: 'findHealthyRestaurants',
          description: 'Find healthy food options near user location',
          parameters: {
            type: 'object',
            properties: {
              latitude: {
                type: 'number',
                description: 'User latitude'
              },
              longitude: {
                type: 'number',
                description: 'User longitude'
              },
              radius: {
                type: 'number',
                description: 'Search radius in meters (default 3000)'
              },
              preferences: {
                type: 'array',
                items: { type: 'string' },
                description: 'Dietary preferences (vegetarian, vegan, gluten-free, etc.)'
              }
            },
            required: ['latitude', 'longitude']
          }
        },
        {
          name: 'findByMoodNeed',
          description: 'Find restaurants based on emotional/energy state',
          parameters: {
            type: 'object',
            properties: {
              latitude: {
                type: 'number',
                description: 'User latitude'
              },
              longitude: {
                type: 'number',
                description: 'User longitude'
              },
              moodNeed: {
                type: 'string',
                enum: ['comfort', 'energy', 'social', 'quiet', 'healthy'],
                description: 'What the user needs emotionally'
              },
              energyLevel: {
                type: 'string',
                enum: ['low', 'medium', 'high'],
                description: 'User current energy level'
              }
            },
            required: ['latitude', 'longitude', 'moodNeed']
          }
        },
        {
          name: 'getRestaurantDetails',
          description: 'Get detailed information about a specific restaurant',
          parameters: {
            type: 'object',
            properties: {
              placeId: {
                type: 'string',
                description: 'Google Places ID'
              }
            },
            required: ['placeId']
          }
        }
      ]
    };
  }

  /**
   * Check if restaurant tool is available
   */
  async isAvailable() {
    return !!this.apiKey;
  }

  /**
   * Find healthy restaurants nearby
   */
  async findHealthyRestaurants(params, context = {}) {
    const { latitude, longitude, radius = 3000, preferences = [] } = params;

    if (!latitude || !longitude) {
      throw new Error('Location (latitude and longitude) is required');
    }

    // Build search query
    let keyword = 'healthy food restaurant';
    if (preferences.length > 0) {
      keyword = preferences.join(' ') + ' restaurant';
    }

    const cacheKey = `healthy_${latitude}_${longitude}_${radius}_${preferences.join('')}`;

    // Check cache
    if (this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < this.cacheTimeout) {
        return cached.data;
      }
    }

    try {
      const response = await axios.get(`${this.baseUrl}/nearbysearch/json`, {
        params: {
          location: `${latitude},${longitude}`,
          radius,
          type: 'restaurant',
          keyword,
          key: this.apiKey
        }
      });

      const restaurants = response.data.results.slice(0, 10).map(place => ({
        id: place.place_id,
        name: place.name,
        address: place.vicinity,
        rating: place.rating,
        totalRatings: place.user_ratings_total,
        priceLevel: this.formatPriceLevel(place.price_level),
        isOpen: place.opening_hours?.open_now,
        location: place.geometry?.location,
        types: place.types?.filter(t => !['point_of_interest', 'establishment'].includes(t)),
        photo: place.photos?.[0]?.photo_reference
          ? this.getPhotoUrl(place.photos[0].photo_reference)
          : null
      }));

      const result = {
        success: true,
        restaurants,
        searchLocation: { latitude, longitude },
        searchRadius: radius,
        preferences,
        message: this.getHealthyEatingMessage(),
        timestamp: new Date().toISOString()
      };

      // Cache result
      this.cache.set(cacheKey, {
        data: result,
        timestamp: Date.now()
      });

      return result;

    } catch (error) {
      console.error('Restaurant search error:', error.message);
      return {
        success: false,
        error: error.message,
        message: 'Unable to search for restaurants. You might try searching manually on Google Maps.'
      };
    }
  }

  /**
   * Find restaurants based on mood/emotional needs
   */
  async findByMoodNeed(params, context = {}) {
    const { latitude, longitude, moodNeed, energyLevel = 'medium' } = params;

    // Map mood needs to search terms and messaging
    const moodConfig = {
      comfort: {
        keywords: this.comfortKeywords,
        message: 'Sometimes comfort food is what we need. Here are some cozy options nearby.',
        types: ['cafe', 'restaurant']
      },
      energy: {
        keywords: ['fresh', 'salad', 'smoothie', 'healthy', 'protein'],
        message: 'Foods that can help boost your energy. Listen to your body.',
        types: ['restaurant', 'cafe']
      },
      social: {
        keywords: ['cafe', 'restaurant', 'brunch', 'casual dining'],
        message: 'Places where you might feel comfortable being around others.',
        types: ['restaurant', 'cafe', 'bar']
      },
      quiet: {
        keywords: ['quiet', 'tea house', 'cafe', 'bakery'],
        message: 'Calmer spots where you can enjoy a meal in peace.',
        types: ['cafe']
      },
      healthy: {
        keywords: this.healthyKeywords,
        message: 'Nutritious options to nourish your body and mind.',
        types: ['restaurant']
      }
    };

    const config = moodConfig[moodNeed] || moodConfig.healthy;

    // Adjust for energy level
    let searchType = config.types[0];
    let additionalKeywords = [];

    if (energyLevel === 'low') {
      additionalKeywords = this.lowEffortKeywords;
      config.message += ' These places offer easier options for when energy is low.';
    }

    const keyword = [...config.keywords, ...additionalKeywords].slice(0, 3).join(' ');

    try {
      const response = await axios.get(`${this.baseUrl}/nearbysearch/json`, {
        params: {
          location: `${latitude},${longitude}`,
          radius: 3000,
          type: searchType,
          keyword,
          key: this.apiKey
        }
      });

      const restaurants = response.data.results.slice(0, 8).map(place => ({
        id: place.place_id,
        name: place.name,
        address: place.vicinity,
        rating: place.rating,
        totalRatings: place.user_ratings_total,
        priceLevel: this.formatPriceLevel(place.price_level),
        isOpen: place.opening_hours?.open_now,
        whyRecommended: this.getWhyRecommended(place, moodNeed),
        photo: place.photos?.[0]?.photo_reference
          ? this.getPhotoUrl(place.photos[0].photo_reference)
          : null
      }));

      return {
        success: true,
        moodNeed,
        energyLevel,
        message: config.message,
        restaurants,
        selfCareTip: this.getSelfCareTip(moodNeed),
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Mood-based search error:', error.message);
      return {
        success: false,
        error: error.message,
        message: 'Unable to search right now. Going out for food is still a good idea if you\'re up for it.',
        selfCareTip: this.getSelfCareTip(moodNeed)
      };
    }
  }

  /**
   * Get detailed restaurant information
   */
  async getRestaurantDetails(params, context = {}) {
    const { placeId } = params;

    const cacheKey = `details_${placeId}`;

    if (this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < this.cacheTimeout) {
        return cached.data;
      }
    }

    try {
      const response = await axios.get(`${this.baseUrl}/details/json`, {
        params: {
          place_id: placeId,
          fields: 'name,formatted_address,formatted_phone_number,opening_hours,website,rating,reviews,price_level,photos,types,url',
          key: this.apiKey
        }
      });

      const place = response.data.result;

      const details = {
        success: true,
        restaurant: {
          id: placeId,
          name: place.name,
          address: place.formatted_address,
          phone: place.formatted_phone_number,
          website: place.website,
          googleMapsUrl: place.url,
          rating: place.rating,
          priceLevel: this.formatPriceLevel(place.price_level),
          hours: place.opening_hours?.weekday_text,
          isOpen: place.opening_hours?.open_now,
          types: place.types?.filter(t => !['point_of_interest', 'establishment'].includes(t)),
          photos: place.photos?.slice(0, 3).map(p => this.getPhotoUrl(p.photo_reference)),
          reviews: place.reviews?.slice(0, 3).map(r => ({
            text: r.text?.substring(0, 200),
            rating: r.rating,
            timeAgo: r.relative_time_description
          }))
        },
        timestamp: new Date().toISOString()
      };

      this.cache.set(cacheKey, {
        data: details,
        timestamp: Date.now()
      });

      return details;

    } catch (error) {
      console.error('Restaurant details error:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get photo URL from reference
   */
  getPhotoUrl(photoReference, maxWidth = 400) {
    if (!photoReference) return null;
    return `${this.baseUrl}/photo?maxwidth=${maxWidth}&photo_reference=${photoReference}&key=${this.apiKey}`;
  }

  /**
   * Format price level
   */
  formatPriceLevel(level) {
    const levels = {
      0: 'Free',
      1: '$',
      2: '$$',
      3: '$$$',
      4: '$$$$'
    };
    return levels[level] || 'Not available';
  }

  /**
   * Get why a restaurant is recommended for a mood
   */
  getWhyRecommended(place, moodNeed) {
    const types = place.types || [];
    const reasons = [];

    if (moodNeed === 'comfort') {
      if (types.includes('cafe')) reasons.push('Cozy cafe atmosphere');
      if (types.includes('bakery')) reasons.push('Fresh baked goods');
    } else if (moodNeed === 'energy') {
      if (place.name?.toLowerCase().includes('fresh')) reasons.push('Fresh ingredients');
      if (place.name?.toLowerCase().includes('healthy')) reasons.push('Health-focused menu');
    } else if (moodNeed === 'social') {
      if (place.user_ratings_total > 100) reasons.push('Popular spot');
    } else if (moodNeed === 'quiet') {
      if (types.includes('cafe')) reasons.push('Quieter atmosphere');
    }

    if (place.rating >= 4.5) reasons.push('Highly rated');
    if (place.opening_hours?.open_now) reasons.push('Open now');

    return reasons.length > 0 ? reasons.join(', ') : 'Worth a try';
  }

  /**
   * Get healthy eating encouragement message
   */
  getHealthyEatingMessage() {
    const messages = [
      'Eating well is a form of self-care. You deserve nourishment.',
      'These options can help support your wellbeing.',
      'Nourishing your body is one way to care for your mind too.',
      'Finding healthy options nearby - you\'re making a good choice.'
    ];
    return messages[Math.floor(Math.random() * messages.length)];
  }

  /**
   * Get self-care tip based on mood need
   */
  getSelfCareTip(moodNeed) {
    const tips = {
      comfort: 'It\'s okay to seek comfort through food sometimes. Balance is key, not perfection.',
      energy: 'Pairing protein with complex carbs can help sustain energy levels.',
      social: 'Even sitting in a cafe around others can help with loneliness. You don\'t have to interact if you don\'t want to.',
      quiet: 'A peaceful meal alone can be rejuvenating. Bring a book or just enjoy the quiet.',
      healthy: 'You\'re making a positive choice. Every nutritious meal is a step toward wellbeing.'
    };
    return tips[moodNeed] || tips.healthy;
  }
}

module.exports = RestaurantTool;
