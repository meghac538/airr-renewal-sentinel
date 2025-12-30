import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  ScatterChart,
  Scatter
} from 'recharts';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

const COLORS = {
  low: '#10B981',
  medium: '#F59E0B', 
  high: '#EF4444',
  expansion: '#8B5CF6'
};

function Dashboard() {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/dashboard`);
      setDashboardData(response.data);
    } catch (err) {
      setError('Failed to load dashboard data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getRiskLevel = (score) => {
    if (score >= 0.7) return 'high';
    if (score >= 0.4) return 'medium';
    return 'low';
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const prepareChartData = () => {
    if (!dashboardData?.customers) return { riskData: [], industryData: [], scatterData: [] };

    // Risk distribution data
    const riskCounts = { low: 0, medium: 0, high: 0 };
    dashboardData.customers.forEach(customer => {
      const level = getRiskLevel(customer.riskScore);
      riskCounts[level]++;
    });

    const riskData = [
      { name: 'Low Risk', value: riskCounts.low, color: COLORS.low },
      { name: 'Medium Risk', value: riskCounts.medium, color: COLORS.medium },
      { name: 'High Risk', value: riskCounts.high, color: COLORS.high }
    ];

    // Industry breakdown
    const industryMap = {};
    dashboardData.customers.forEach(customer => {
      if (!industryMap[customer.industry]) {
        industryMap[customer.industry] = { 
          industry: customer.industry, 
          customers: 0, 
          value: 0,
          avgRisk: 0,
          totalRisk: 0
        };
      }
      industryMap[customer.industry].customers++;
      industryMap[customer.industry].value += customer.contract_value;
      industryMap[customer.industry].totalRisk += customer.riskScore;
    });

    const industryData = Object.values(industryMap).map(item => ({
      ...item,
      avgRisk: Math.round((item.totalRisk / item.customers) * 100)
    }));

    // Risk vs Value scatter plot
    const scatterData = dashboardData.customers.map(customer => ({
      x: customer.riskScore * 100,
      y: customer.contract_value / 1000, // Convert to thousands
      name: customer.name,
      expansion: customer.expansionScore * 100
    }));

    return { riskData, industryData, scatterData };
  };

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!dashboardData) return <div className="error">No data available</div>;

  const { riskData, industryData, scatterData } = prepareChartData();

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Customer Renewal & Expansion Dashboard</h1>
        <p className="dashboard-subtitle">Real-time insights into customer health and growth opportunities</p>
      </div>
      
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{dashboardData.totalCustomers}</div>
          <div className="stat-label">Total Customers</div>
          <div className="stat-trend">Portfolio Overview</div>
        </div>
        
        <div className="stat-card high-risk">
          <div className="stat-value">{dashboardData.highRiskCustomers}</div>
          <div className="stat-label">High Risk Renewals</div>
          <div className="stat-trend">Requires Immediate Attention</div>
        </div>
        
        <div className="stat-card expansion">
          <div className="stat-value">{dashboardData.expansionOpportunities}</div>
          <div className="stat-label">Expansion Opportunities</div>
          <div className="stat-trend">Growth Potential</div>
        </div>
        
        <div className="stat-card value">
          <div className="stat-value">{formatCurrency(dashboardData.totalContractValue)}</div>
          <div className="stat-label">Total Contract Value</div>
          <div className="stat-trend">{formatCurrency(dashboardData.atRiskValue)} at risk</div>
        </div>
      </div>

      <div className="charts-grid">
        <div className="chart-card">
          <h3>Risk Distribution</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={riskData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={5}
                dataKey="value"
              >
                {riskData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <h3>Industry Analysis</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={industryData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="industry" angle={-45} textAnchor="end" height={80} />
              <YAxis />
              <Tooltip formatter={(value, name) => [
                name === 'avgRisk' ? `${value}%` : formatCurrency(value * 1000),
                name === 'avgRisk' ? 'Avg Risk' : 'Contract Value'
              ]} />
              <Legend />
              <Bar dataKey="value" fill="#3B82F6" name="Contract Value ($K)" />
              <Bar dataKey="avgRisk" fill="#EF4444" name="Avg Risk (%)" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card wide">
          <h3>Risk vs Contract Value Analysis</h3>
          <ResponsiveContainer width="100%" height={300}>
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                type="number" 
                dataKey="x" 
                name="Risk Score" 
                unit="%"
                domain={[0, 100]}
              />
              <YAxis 
                type="number" 
                dataKey="y" 
                name="Contract Value" 
                unit="K"
              />
              <Tooltip 
                cursor={{ strokeDasharray: '3 3' }}
                formatter={(value, name) => [
                  name === 'x' ? `${value}%` : `$${value}K`,
                  name === 'x' ? 'Risk Score' : 'Contract Value'
                ]}
                labelFormatter={(label, payload) => 
                  payload?.[0]?.payload?.name || 'Customer'
                }
              />
              <Scatter 
                data={scatterData} 
                fill="#8B5CF6"
                name="Customers"
              />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="customers-table">
        <div className="table-header">
          <h2>Customer Risk Overview</h2>
          <p>Click on any customer for detailed analysis and risk factors</p>
        </div>
        
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Industry</th>
                <th>Contract Value</th>
                <th>Renewal Date</th>
                <th>Renewal Risk</th>
                <th>Expansion Score</th>
                <th>Account Manager</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {dashboardData.customers
                .sort((a, b) => b.riskScore - a.riskScore)
                .map(customer => {
                  const riskLevel = getRiskLevel(customer.riskScore);
                  const daysToRenewal = Math.ceil(
                    (new Date(customer.contract_end_date) - new Date()) / (1000 * 60 * 60 * 24)
                  );
                  
                  return (
                    <tr key={customer.id} className={`risk-${riskLevel}`}>
                      <td>
                        <Link to={`/customer/${customer.id}`} className="customer-link">
                          <strong>{customer.name}</strong>
                          <small>{customer.email}</small>
                        </Link>
                      </td>
                      <td>
                        <span className="industry-tag">{customer.industry}</span>
                      </td>
                      <td className="currency">{formatCurrency(customer.contract_value)}</td>
                      <td>
                        <div className="renewal-date">
                          {formatDate(customer.contract_end_date)}
                          <small className={daysToRenewal < 90 ? 'urgent' : ''}>
                            {daysToRenewal} days
                          </small>
                        </div>
                      </td>
                      <td>
                        <div className="risk-indicator">
                          <span className={`risk-score risk-${riskLevel}`}>
                            {Math.round(customer.riskScore * 100)}%
                          </span>
                          <div className={`risk-bar risk-${riskLevel}`}>
                            <div 
                              className="risk-fill" 
                              style={{ width: `${customer.riskScore * 100}%` }}
                            ></div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="expansion-indicator">
                          <span className="expansion-score">
                            {Math.round(customer.expansionScore * 100)}%
                          </span>
                          {customer.expansionScore > 0.7 && (
                            <span className="opportunity-badge">🚀 High Potential</span>
                          )}
                        </div>
                      </td>
                      <td>{customer.account_manager}</td>
                      <td>
                        <div className="status-indicators">
                          {riskLevel === 'high' && <span className="status-badge danger">⚠️ At Risk</span>}
                          {customer.expansionScore > 0.7 && <span className="status-badge success">💰 Expand</span>}
                          {riskLevel === 'low' && customer.expansionScore < 0.3 && <span className="status-badge stable">✅ Stable</span>}
                        </div>
                      </td>
                    </tr>
                  );
                })
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;