#!/usr/bin/env node

// n8n Workflow Simulator for Airr Renewal Risk Calculator
// This simulates the n8n workflow without requiring n8n installation

const http = require('http');

const API_BASE = 'http://localhost:3001';

async function makeRequest(url, method = 'GET', data = null) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port,
      path: urlObj.pathname,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      }
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        try {
          const result = JSON.parse(body);
          resolve(result);
        } catch (e) {
          resolve(body);
        }
      });
    });

    req.on('error', reject);
    
    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

async function runWorkflow() {
  console.log('🚀 Starting Airr Renewal Risk Calculation Workflow...\n');

  try {
    // Step 1: Get all customers
    console.log('📋 Step 1: Fetching all customers...');
    const customers = await makeRequest(`${API_BASE}/api/customers`);
    console.log(`   Found ${customers.length} customers\n`);

    // Step 2: Calculate risk for each customer
    console.log('🔍 Step 2: Calculating risk scores...');
    const results = [];
    
    for (const customer of customers) {
      console.log(`   Processing: ${customer.name}`);
      try {
        const riskResult = await makeRequest(`${API_BASE}/api/calculate-risk/${customer.id}`, 'POST');
        results.push({ customer, risk: riskResult });
        console.log(`   ✅ Risk calculated: ${Math.round(riskResult.renewal_risk_score * 100)}%`);
      } catch (error) {
        console.log(`   ❌ Error calculating risk for ${customer.name}: ${error.message}`);
      }
    }

    console.log('\n🎯 Step 3: Processing alerts and opportunities...\n');

    // Step 3: Check for high-risk customers
    const highRiskCustomers = results.filter(r => r.risk.renewal_risk_score > 0.6);
    if (highRiskCustomers.length > 0) {
      console.log('🚨 HIGH RISK ALERTS:');
      highRiskCustomers.forEach(({ customer, risk }) => {
        const daysToRenewal = Math.ceil((new Date(customer.contract_end_date) - new Date()) / (1000 * 60 * 60 * 24));
        console.log(`
🚨 HIGH RISK ALERT 🚨
Customer: ${customer.name}
Risk Score: ${Math.round(risk.renewal_risk_score * 100)}%
Contract Value: $${customer.contract_value}
Days to Renewal: ${daysToRenewal}

Risk Factors:
${risk.risk_factors.map(f => `• ${f}`).join('\n')}

Action Required: Contact account manager ${customer.account_manager}
${'='.repeat(60)}`);
      });
    }

    // Step 4: Check for expansion opportunities
    const expansionOpportunities = results.filter(r => r.risk.expansion_opportunity_score > 0.4);
    if (expansionOpportunities.length > 0) {
      console.log('\n💰 EXPANSION OPPORTUNITIES:');
      expansionOpportunities.forEach(({ customer, risk }) => {
        console.log(`
💰 EXPANSION OPPORTUNITY 💰
Customer: ${customer.name}
Expansion Score: ${Math.round(risk.expansion_opportunity_score * 100)}%
Current Contract: $${customer.contract_value}

Opportunities:
${risk.expansion_opportunities.map(o => `• ${o}`).join('\n')}

Recommendation: Schedule expansion discussion with ${customer.account_manager}
${'='.repeat(60)}`);
      });
    }

    console.log(`\n✅ Workflow completed successfully!`);
    console.log(`📊 Summary:`);
    console.log(`   • Total customers processed: ${results.length}`);
    console.log(`   • High-risk customers: ${highRiskCustomers.length}`);
    console.log(`   • Expansion opportunities: ${expansionOpportunities.length}`);

  } catch (error) {
    console.error('❌ Workflow failed:', error.message);
  }
}

// Create a simple HTTP server to simulate n8n webhook
const server = http.createServer(async (req, res) => {
  if (req.url === '/webhook/risk-calculation-trigger' && req.method === 'POST') {
    console.log('📡 Webhook triggered!');
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'Workflow triggered' }));
    
    // Run workflow asynchronously
    setTimeout(runWorkflow, 100);
  } else if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'n8n simulator running' }));
  } else {
    res.writeHead(404);
    res.end('Not found');
  }
});

const PORT = 5679;
server.listen(PORT, () => {
  console.log(`🤖 n8n Workflow Simulator running on http://localhost:${PORT}`);
  console.log(`📡 Webhook endpoint: http://localhost:${PORT}/webhook/risk-calculation-trigger`);
  console.log(`🏥 Health check: http://localhost:${PORT}/health`);
  console.log('\n💡 To trigger workflow manually, run:');
  console.log(`   curl -X POST http://localhost:${PORT}/webhook/risk-calculation-trigger`);
  console.log('\n🔄 Running initial workflow...\n');
  
  // Run workflow on startup
  setTimeout(runWorkflow, 1000);
});

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Shutting down n8n simulator...');
  server.close(() => {
    process.exit(0);
  });
});