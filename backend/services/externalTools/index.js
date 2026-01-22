/**
 * External Tools Index
 *
 * Registers all external tools with the tool registry and
 * exports the configured registry for use by agents.
 *
 * Available Tools:
 * - calendar: Google Calendar integration (ActivityAgent)
 * - vision: Gemini Vision meal analysis (NutritionAgent)
 * - weather: OpenWeatherMap integration (EnergyAgent)
 * - mindfulness: Built-in meditation/breathing timer (WorryAgent)
 * - spoonacular: Recipe search by ingredients (PhysicalAgent)
 * - recipeEnhancer: LLM-powered depression-friendly recipe formatting
 * - restaurant: Nearby healthy restaurant finder (PhysicalAgent)
 */

const toolRegistry = require('./toolRegistry');
const CalendarTool = require('./calendarTool');
const VisionTool = require('./visionTool');
const WeatherTool = require('./weatherTool');
const MindfulnessTool = require('./mindfulnessTool');
const SpoonacularTool = require('./spoonacularTool');
const RecipeLLMEnhancer = require('./recipeLLMEnhancer');
const RestaurantTool = require('./restaurantTool');

// Create tool instances
const calendarTool = new CalendarTool();
const visionTool = new VisionTool();
const weatherTool = new WeatherTool();
const mindfulnessTool = new MindfulnessTool();
const spoonacularTool = new SpoonacularTool();
const recipeLLMEnhancer = new RecipeLLMEnhancer();
const restaurantTool = new RestaurantTool();

// Register tools with their schemas
toolRegistry.registerTool('calendar', calendarTool, CalendarTool.getSchema());
toolRegistry.registerTool('vision', visionTool, VisionTool.getSchema());
toolRegistry.registerTool('weather', weatherTool, WeatherTool.getSchema());
toolRegistry.registerTool('mindfulness', mindfulnessTool, MindfulnessTool.getSchema());
toolRegistry.registerTool('spoonacular', spoonacularTool, SpoonacularTool.getSchema());
toolRegistry.registerTool('recipeEnhancer', recipeLLMEnhancer, RecipeLLMEnhancer.getSchema());
toolRegistry.registerTool('restaurant', restaurantTool, RestaurantTool.getSchema());

/**
 * Get tool availability status
 */
async function getToolAvailability() {
  return {
    calendar: await toolRegistry.isToolAvailable('calendar'),
    vision: await toolRegistry.isToolAvailable('vision'),
    weather: await toolRegistry.isToolAvailable('weather'),
    mindfulness: await toolRegistry.isToolAvailable('mindfulness'),
    spoonacular: await toolRegistry.isToolAvailable('spoonacular'),
    recipeEnhancer: await toolRegistry.isToolAvailable('recipeEnhancer'),
    restaurant: await toolRegistry.isToolAvailable('restaurant')
  };
}

/**
 * Get all function declarations for Gemini
 */
function getAllFunctionDeclarations() {
  return toolRegistry.getGeminiFunctionDeclarations();
}

/**
 * Agent-to-tool mapping (Cluster-based architecture)
 * Defines which tools each agent/cluster has access to
 */
const agentToolAccess = {
  // Cluster agents (new architecture)
  emotional: ['mindfulness', 'weather'],           // C1: Mood, C2: Interest
  cognitive: ['mindfulness'],                      // C3-C6: Self-worth, Concentration, Worry, Scary Thoughts
  physical: ['spoonacular', 'recipeEnhancer', 'restaurant', 'vision', 'calendar', 'weather'], // C7-C10: Sleep, Appetite, Psychomotor, Energy
  activity: ['calendar', 'weather'],               // C11: Functioning

  // Legacy agent names (backwards compatibility)
  nutrition: ['vision', 'spoonacular', 'recipeEnhancer', 'restaurant'],
  energy: ['weather', 'spoonacular'],
  worry: ['mindfulness'],
  sleep: ['calendar', 'mindfulness'],
  mood: ['mindfulness', 'weather']
};

/**
 * Get tools available to a specific agent
 */
function getAgentTools(agentName) {
  const tools = agentToolAccess[agentName.toLowerCase()] || [];
  return tools.map(toolName => ({
    name: toolName,
    capabilities: toolRegistry.getToolCapabilities(toolName)
  }));
}

/**
 * Execute a tool call from an agent
 */
async function executeAgentToolCall(agentName, toolName, functionName, params, context = {}) {
  // Verify agent has access to this tool
  const allowedTools = agentToolAccess[agentName.toLowerCase()] || [];
  if (!allowedTools.includes(toolName)) {
    throw new Error(`Agent ${agentName} does not have access to tool ${toolName}`);
  }

  return toolRegistry.executeTool(toolName, functionName, params, context);
}

module.exports = {
  toolRegistry,
  calendarTool,
  visionTool,
  weatherTool,
  mindfulnessTool,
  spoonacularTool,
  recipeLLMEnhancer,
  restaurantTool,
  getToolAvailability,
  getAllFunctionDeclarations,
  getAgentTools,
  executeAgentToolCall,
  agentToolAccess
};
