/**
 * Recovery Agents System - Cluster-Based Architecture
 *
 * Agentic recovery system that activates specialized agents based on
 * assessment results. Agents are organized into SNAM clusters:
 *
 * - Emotional/Mental: C1 (Mood), C2 (Interest/Enjoyment)
 * - Knowing/Understanding & Behaviour: C3 (Self-worth), C4 (Concentration), C5 (Worry), C6 (Scary Thoughts)
 * - Physical: C7 (Sleep), C8 (Appetite), C9 (Psychomotor), C10 (Energy)
 * - Activity: C11 (Functioning)
 *
 * Architecture:
 * Assessment Results → Orchestrator → Cluster Agents → Daily Check-ins
 */

// Import cluster-based agents
const EmotionalMentalAgent = require('./emotionalMentalAgent');
const CognitiveBehaviourAgent = require('./cognitiveBehaviourAgent');
const PhysicalAgent = require('./physicalAgent');
const ActivityFunctioningAgent = require('./activityFunctioningAgent');

class RecoveryOrchestrator {
  constructor() {
    // Cluster-based agents (SNAM structure)
    this.agents = {
      emotional: EmotionalMentalAgent,           // C1: Mood, C2: Interest/Enjoyment
      cognitive: CognitiveBehaviourAgent,        // C3-C6: Self-worth, Concentration, Worry, Scary Thoughts
      physical: PhysicalAgent,                   // C7-C10: Sleep, Appetite, Psychomotor, Energy
      activity: ActivityFunctioningAgent         // C11: Functioning
    };

    // Cluster names for display
    this.clusterNames = {
      emotional: 'Emotional/Mental',
      cognitive: 'Knowing/Understanding and Behaviour',
      physical: 'Physical',
      activity: 'Activity'
    };

    // Criterion to cluster mapping (SNAM structure)
    this.criteriaClusterMap = {
      1: 'emotional',    // C1: Mood → Emotional/Mental
      2: 'emotional',    // C2: Interest/Enjoyment → Emotional/Mental
      3: 'cognitive',    // C3: Self-worth → Cognitive/Behaviour
      4: 'cognitive',    // C4: Concentration → Cognitive/Behaviour
      5: 'cognitive',    // C5: Worry/Anxiety → Cognitive/Behaviour
      6: 'cognitive',    // C6: Scary Thoughts (CRITICAL) → Cognitive/Behaviour
      7: 'physical',     // C7: Sleep → Physical
      8: 'physical',     // C8: Appetite → Physical
      9: 'physical',     // C9: Psychomotor → Physical
      10: 'physical',    // C10: Energy → Physical
      11: 'activity'     // C11: Functioning → Activity
    };

    // Criterion names for reference
    this.criterionNames = {
      1: 'Mood',
      2: 'Interest/Enjoyment',
      3: 'Self-worth',
      4: 'Concentration',
      5: 'Worry/Anxiety',
      6: 'Scary Thoughts',
      7: 'Sleep',
      8: 'Appetite',
      9: 'Psychomotor',
      10: 'Energy',
      11: 'Functioning'
    };
  }

  /**
   * Activate agents based on assessment results
   * @param {Object} assessmentResult - Completed assessment with scores
   * @returns {Object} Activation result with active agents and initial tasks
   */
  async activateAgents(assessmentResult) {
    const { snamScores, userId } = assessmentResult;
    const rawCriteriaScores = snamScores?.criteriaScores || [];

    // Convert array format to object format if needed
    let criteriaScores = {};
    if (Array.isArray(rawCriteriaScores)) {
      rawCriteriaScores.forEach(item => {
        if (item.criteria !== undefined && item.score !== undefined) {
          criteriaScores[item.criteria] = item.score;
        }
      });
    } else {
      criteriaScores = rawCriteriaScores;
    }

    const activatedClusters = new Set();
    const initialTasks = [];
    const clusterScores = {
      emotional: { criteria: [], totalScore: 0 },
      cognitive: { criteria: [], totalScore: 0 },
      physical: { criteria: [], totalScore: 0 },
      activity: { criteria: [], totalScore: 0 }
    };

    // Determine which clusters to activate based on scores
    for (const [criterion, score] of Object.entries(criteriaScores)) {
      const criterionNum = parseInt(criterion);
      const clusterName = this.criteriaClusterMap[criterionNum];

      if (clusterName && score >= 1) {
        // Track cluster scores
        clusterScores[clusterName].criteria.push({
          criterion: criterionNum,
          name: this.criterionNames[criterionNum],
          score: score
        });
        clusterScores[clusterName].totalScore += score;

        // Activate the cluster agent if not already activated
        if (!activatedClusters.has(clusterName)) {
          activatedClusters.add(clusterName);

          // Get initial task from cluster agent
          const agent = this.agents[clusterName];
          if (agent && agent.getInitialTask) {
            const task = await agent.getInitialTask(userId, score, criterionNum);
            if (task) {
              initialTasks.push({
                cluster: clusterName,
                clusterDisplayName: this.clusterNames[clusterName],
                ...task
              });
            }
          }
        }
      }
    }

    // Check for critical state (C6: Scary Thoughts)
    let criticalAlert = null;
    if (criteriaScores[6] >= 2) {
      criticalAlert = {
        isCritical: true,
        criterion: 6,
        message: 'We notice you may be having difficult thoughts. Your safety matters. Please consider reaching out to a crisis line.',
        resources: {
          lifeline: '988',
          textLine: 'Text HOME to 741741',
          emergency: '911'
        }
      };
    }

    // Store activation state
    const activationState = {
      userId,
      assessmentId: assessmentResult._id,
      activatedClusters: Array.from(activatedClusters),
      clusterScores,
      activatedAt: new Date(),
      severityLevel: snamScores?.severityLevel,
      totalScore: snamScores?.totalScore,
      criticalAlert
    };

    return {
      success: true,
      activationState,
      initialTasks,
      criticalAlert,
      message: `Activated ${activatedClusters.size} recovery clusters: ${Array.from(activatedClusters).map(c => this.clusterNames[c]).join(', ')}`
    };
  }

  /**
   * Get daily check-in from all active clusters
   * @param {String} userId - User ID
   * @param {Array} activeClusters - List of active cluster names
   * @returns {Array} Check-in messages from agents
   */
  async getDailyCheckIns(userId, activeClusters) {
    const checkIns = [];

    for (const clusterName of activeClusters) {
      const agent = this.agents[clusterName];
      if (agent && agent.generateCheckIn) {
        const checkIn = await agent.generateCheckIn(userId);
        if (checkIn) {
          checkIns.push({
            cluster: clusterName,
            clusterDisplayName: this.clusterNames[clusterName],
            ...checkIn
          });
        }
      }
    }

    return checkIns;
  }

  /**
   * Process user response to cluster agent check-in
   * @param {String} clusterName - Cluster that asked the question
   * @param {String} userId - User ID
   * @param {String} response - User's response
   * @returns {Object} Agent's follow-up and any updates
   */
  async processAgentResponse(clusterName, userId, response) {
    const agent = this.agents[clusterName];
    if (!agent) {
      return { error: 'Cluster agent not found' };
    }

    if (agent.processResponse) {
      return await agent.processResponse(userId, response);
    }

    return { message: 'Response recorded' };
  }

  /**
   * Get progress report from all clusters
   * @param {String} userId - User ID
   * @param {Array} activeClusters - List of active cluster names
   * @returns {Object} Combined progress report
   */
  async getProgressReport(userId, activeClusters) {
    const reports = {};

    for (const clusterName of activeClusters) {
      const agent = this.agents[clusterName];
      if (agent && agent.getProgressReport) {
        reports[clusterName] = {
          displayName: this.clusterNames[clusterName],
          ...(await agent.getProgressReport(userId))
        };
      }
    }

    return {
      userId,
      generatedAt: new Date(),
      clusterReports: reports,
      overallProgress: this.calculateOverallProgress(reports)
    };
  }

  /**
   * Generate wellness plan from all active clusters
   * @param {String} userId - User ID
   * @param {Object} criteriaScores - Scores for each criterion
   * @returns {Object} Combined wellness plan
   */
  async generateWellnessPlan(userId, criteriaScores) {
    const plans = {};

    for (const [clusterName, agent] of Object.entries(this.agents)) {
      if (agent && agent.generateWellnessPlan) {
        // Get scores relevant to this cluster
        const clusterCriteria = Object.entries(this.criteriaClusterMap)
          .filter(([_, cluster]) => cluster === clusterName)
          .map(([criterion]) => parseInt(criterion));

        const clusterScores = {};
        clusterCriteria.forEach(c => {
          clusterScores[c] = criteriaScores[c] || 0;
        });

        // Check if any criteria in this cluster have scores
        const hasScores = Object.values(clusterScores).some(s => s >= 1);
        if (hasScores) {
          plans[clusterName] = {
            displayName: this.clusterNames[clusterName],
            ...(await agent.generateWellnessPlan(userId, clusterScores))
          };
        }
      }
    }

    return {
      userId,
      generatedAt: new Date(),
      clusterPlans: plans,
      combinedPractices: this.combineDailyPractices(plans)
    };
  }

  /**
   * Combine daily practices from all cluster plans
   */
  combineDailyPractices(plans) {
    const allPractices = [];

    for (const [clusterName, plan] of Object.entries(plans)) {
      if (plan.dailyPractices) {
        plan.dailyPractices.forEach(practice => {
          allPractices.push({
            cluster: clusterName,
            clusterDisplayName: this.clusterNames[clusterName],
            practice
          });
        });
      }
    }

    return allPractices;
  }

  /**
   * Calculate overall progress from cluster reports
   */
  calculateOverallProgress(reports) {
    const trends = Object.values(reports).map(r => r?.trend || 'stable');

    const improving = trends.filter(t => t === 'improving').length;
    const worsening = trends.filter(t => t === 'worsening').length;

    if (improving > worsening) return 'improving';
    if (worsening > improving) return 'worsening';
    return 'stable';
  }

  /**
   * Get check-in questions for a specific criterion
   */
  getCheckInQuestionsForCriterion(criterion) {
    const clusterName = this.criteriaClusterMap[criterion];
    const agent = this.agents[clusterName];

    if (agent && agent.checkInQuestions) {
      return agent.checkInQuestions.filter(q =>
        q.criteria.includes(criterion)
      );
    }

    return [];
  }

  /**
   * Get intervention for a specific criterion and severity
   */
  getInterventionForCriterion(criterion, severityScore) {
    const clusterName = this.criteriaClusterMap[criterion];
    const agent = this.agents[clusterName];

    if (agent && agent.getInterventionForCriterion) {
      return agent.getInterventionForCriterion(criterion, severityScore);
    }

    if (agent && agent.selectIntervention) {
      return agent.selectIntervention(severityScore);
    }

    return null;
  }
}

module.exports = {
  RecoveryOrchestrator,
  // Export cluster-based agents
  EmotionalMentalAgent,
  CognitiveBehaviourAgent,
  PhysicalAgent,
  ActivityFunctioningAgent
};
