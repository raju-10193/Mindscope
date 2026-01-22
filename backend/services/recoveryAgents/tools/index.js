/**
 * Recovery Agent Tools Index
 *
 * Exports all cluster-specific tools for use by recovery agents.
 *
 * Tools:
 * - emotionalTools: Mood tracking, journaling, gratitude (C1, C2)
 * - cognitiveTools: Thought reframing, worry management, grounding (C3-C6)
 * - physicalTools: Sleep, nutrition, energy, activity (C7-C10)
 * - activityTools: Task breakdown, behavioral activation, routines (C11)
 */

const emotionalTools = require('./emotionalTools');
const cognitiveTools = require('./cognitiveTools');
const physicalTools = require('./physicalTools');
const activityTools = require('./activityTools');

module.exports = {
  emotionalTools,
  cognitiveTools,
  physicalTools,
  activityTools,

  // Convenience mappings by cluster
  getToolsForCluster: (clusterName) => {
    const mapping = {
      emotional: emotionalTools,
      cognitive: cognitiveTools,
      physical: physicalTools,
      activity: activityTools
    };
    return mapping[clusterName] || null;
  },

  // Get all tools
  getAllTools: () => ({
    emotional: emotionalTools,
    cognitive: cognitiveTools,
    physical: physicalTools,
    activity: activityTools
  })
};
