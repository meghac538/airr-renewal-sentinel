const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');
const cron = require('node-cron');

const app = express();
const PORT = process.env.PORT || 3001;

// Force local Supabase connection
const supabase = createClient(
  'http://127.0.0.1:54321',
  'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH'
);

app.use(cors());
app.use(express.json());

// Risk scoring algorithm
function calculateRenewalRisk(customer, recentUsage, communications) {
  let riskScore = 0;
  const factors = [];

  // Contract timeline risk (higher risk as renewal approaches)
  const daysToRenewal = Math.ceil((new Date(customer.contract_end_date) - new Date()) / (1000 * 60 * 60 * 24));
  if (daysToRenewal < 30) {
    riskScore += 0.3;
    factors.push('Contract expires within 30 days');
  } else if (daysToRenewal < 90) {
    riskScore += 0.1;
    factors.push('Contract expires within 90 days');
  }

  // Usage trend analysis
  if (recentUsage.length >= 7) {
    const recent7Days = recentUsage.slice(-7);
    const previous7Days = recentUsage.slice(-14, -7);
    
    const recentAvgUsers = recent7Days.reduce((sum, day) => sum + day.active_users, 0) / 7;
    const previousAvgUsers = previous7Days.reduce((sum, day) => sum + day.active_users, 0) / 7;
    
    const usageChange = (recentAvgUsers - previousAvgUsers) / previousAvgUsers;
    
    if (usageChange < -0.2) {
      riskScore += 0.25;
      factors.push('Significant decrease in active users');
    } else if (usageChange < -0.1) {
      riskScore += 0.15;
      factors.push('Moderate decrease in active users');
    }

    // Low overall usage
    if (recentAvgUsers < 10) {
      riskScore += 0.2;
      factors.push('Very low user engagement');
    }
  }

  // Support ticket frequency
  const recentTickets = recentUsage.slice(-30).reduce((sum, day) => sum + day.support_tickets, 0);
  if (recentTickets > 10) {
    riskScore += 0.2;
    factors.push('High support ticket volume');
  } else if (recentTickets > 5) {
    riskScore += 0.1;
    factors.push('Moderate support ticket volume');
  }

  // Communication sentiment
  const recentComms = communications.filter(c => 
    new Date(c.communication_date) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  );
  const negativeComms = recentComms.filter(c => c.sentiment === 'negative').length;
  if (negativeComms > 0) {
    riskScore += negativeComms * 0.1;
    factors.push(`${negativeComms} negative communication(s) in last 30 days`);
  }

  // Feature adoption
  const avgAdoption = recentUsage.slice(-30).reduce((sum, day) => sum + day.feature_adoption_score, 0) / 30;
  if (avgAdoption < 0.3) {
    riskScore += 0.15;
    factors.push('Low feature adoption score');
  }

  return {
    score: Math.min(riskScore, 1),
    factors
  };
}

function calculateExpansionOpportunity(customer, recentUsage, communications) {
  let opportunityScore = 0;
  const opportunities = [];

  // High usage indicates expansion potential
  if (recentUsage.length >= 7) {
    const recent7Days = recentUsage.slice(-7);
    const avgUsers = recent7Days.reduce((sum, day) => sum + day.active_users, 0) / 7;
    const avgApiCalls = recent7Days.reduce((sum, day) => sum + day.api_calls, 0) / 7;
    
    if (avgUsers > 100) {
      opportunityScore += 0.3;
      opportunities.push('High user engagement suggests expansion potential');
    }
    
    if (avgApiCalls > 50000) {
      opportunityScore += 0.2;
      opportunities.push('High API usage indicates need for higher tier');
    }
  }

  // Feature adoption
  const avgAdoption = recentUsage.slice(-30).reduce((sum, day) => sum + day.feature_adoption_score, 0) / 30;
  if (avgAdoption > 0.7) {
    opportunityScore += 0.25;
    opportunities.push('High feature adoption indicates readiness for advanced features');
  }

  // Positive communications
  const recentComms = communications.filter(c => 
    new Date(c.communication_date) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  );
  const positiveComms = recentComms.filter(c => c.sentiment === 'positive').length;
  if (positiveComms > 2) {
    opportunityScore += 0.2;
    opportunities.push('Multiple positive interactions indicate satisfaction');
  }

  // Company size expansion potential
  if (customer.company_size === 'small' || customer.company_size === 'medium') {
    opportunityScore += 0.1;
    opportunities.push('Company size suggests growth potential');
  }

  return {
    score: Math.min(opportunityScore, 1),
    opportunities
  };
}

// API Routes
app.get('/api/customers', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('customers')
      .select(`
        *,
        risk_scores (
          renewal_risk_score,
          expansion_opportunity_score,
          risk_factors,
          expansion_opportunities,
          last_calculated
        )
      `)
      .order('name');

    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/customers/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('*')
      .eq('id', id)
      .single();

    if (customerError) throw customerError;

    const { data: usage, error: usageError } = await supabase
      .from('usage_metrics')
      .select('*')
      .eq('customer_id', id)
      .order('metric_date', { ascending: false })
      .limit(90);

    if (usageError) throw usageError;

    const { data: communications, error: commsError } = await supabase
      .from('communication_logs')
      .select('*')
      .eq('customer_id', id)
      .order('communication_date', { ascending: false });

    if (commsError) throw commsError;

    const { data: riskScore, error: riskError } = await supabase
      .from('risk_scores')
      .select('*')
      .eq('customer_id', id)
      .order('created_at', { ascending: false })
      .limit(1);

    if (riskError) throw riskError;

    res.json({
      customer,
      usage,
      communications,
      riskScore: riskScore[0] || null
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/calculate-risk/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const { data: customer } = await supabase
      .from('customers')
      .select('*')
      .eq('id', id)
      .single();

    const { data: usage } = await supabase
      .from('usage_metrics')
      .select('*')
      .eq('customer_id', id)
      .order('metric_date', { ascending: false })
      .limit(90);

    const { data: communications } = await supabase
      .from('communication_logs')
      .select('*')
      .eq('customer_id', id)
      .order('communication_date', { ascending: false });

    const renewalRisk = calculateRenewalRisk(customer, usage, communications);
    const expansionOpportunity = calculateExpansionOpportunity(customer, usage, communications);

    // Delete existing record first, then insert new one
    await supabase
      .from('risk_scores')
      .delete()
      .eq('customer_id', id);

    const { data, error } = await supabase
      .from('risk_scores')
      .insert({
        customer_id: id,
        renewal_risk_score: renewalRisk.score,
        expansion_opportunity_score: expansionOpportunity.score,
        risk_factors: renewalRisk.factors,
        expansion_opportunities: expansionOpportunity.opportunities,
        last_calculated: new Date().toISOString()
      })
      .select()
      .single();

    if (error) throw error;
    res.json(data);
  } catch (error) {
    console.error('Calculate risk error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/dashboard', async (req, res) => {
  try {
    console.log('Dashboard endpoint called');
    
    // Get customers first
    const { data: customers, error: customersError } = await supabase
      .from('customers')
      .select('*');

    if (customersError) {
      console.error('Customers error:', customersError);
      throw customersError;
    }

    if (!customers || customers.length === 0) {
      console.log('No customers found, returning empty response');
      return res.json({
        totalCustomers: 0,
        highRiskCustomers: 0,
        expansionOpportunities: 0,
        totalContractValue: 0,
        atRiskValue: 0,
        customers: []
      });
    }

    // Get all risk scores
    const { data: riskScores, error: riskError } = await supabase
      .from('risk_scores')
      .select('*');

    console.log('Risk scores:', riskScores);

    // Merge customers with their risk scores
    const customersWithRisk = customers.map(customer => {
      const riskScore = riskScores?.find(r => r.customer_id === customer.id);
      return {
        ...customer,
        riskScore: riskScore?.renewal_risk_score || 0,
        expansionScore: riskScore?.expansion_opportunity_score || 0,
        risk_factors: riskScore?.risk_factors || [],
        expansion_opportunities: riskScore?.expansion_opportunities || []
      };
    });

    const highRisk = customersWithRisk.filter(c => c.riskScore > 0.6).length;
    const expansionOpportunities = customersWithRisk.filter(c => c.expansionScore > 0.4).length;
    const totalValue = customers.reduce((sum, c) => sum + parseFloat(c.contract_value || 0), 0);
    const atRiskValue = customersWithRisk
      .filter(c => c.riskScore > 0.6)
      .reduce((sum, c) => sum + parseFloat(c.contract_value || 0), 0);

    res.json({
      totalCustomers: customers.length,
      highRiskCustomers: highRisk,
      expansionOpportunities,
      totalContractValue: totalValue,
      atRiskValue,
      customers: customersWithRisk
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Scheduled risk calculation (runs every hour)
cron.schedule('0 * * * *', async () => {
  console.log('Running scheduled risk calculation...');
  try {
    const { data: customers } = await supabase
      .from('customers')
      .select('id');

    for (const customer of customers) {
      await fetch(`http://localhost:${PORT}/api/calculate-risk/${customer.id}`, {
        method: 'POST'
      });
    }
    console.log('Risk calculation completed');
  } catch (error) {
    console.error('Error in scheduled risk calculation:', error);
  }
});

app.listen(PORT, () => {
  console.log(`API server running on port ${PORT}`);
});