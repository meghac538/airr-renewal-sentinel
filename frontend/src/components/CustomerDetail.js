import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

function CustomerDetail() {
  const { id } = useParams();
  const [customerData, setCustomerData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchCustomerData();
  }, [id]);

  const fetchCustomerData = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/customers/${id}`);
      setCustomerData(response.data);
    } catch (err) {
      setError('Failed to load customer data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const recalculateRisk = async () => {
    try {
      setLoading(true);
      await axios.post(`${API_URL}/api/calculate-risk/${id}`);
      await fetchCustomerData();
    } catch (err) {
      setError('Failed to recalculate risk');
      console.error(err);
    } finally {
      setLoading(false);
    }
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

  const getDaysToRenewal = (endDate) => {
    const today = new Date();
    const renewal = new Date(endDate);
    const diffTime = renewal - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  if (loading) return <div className="loading">Loading customer details...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!customerData) return <div className="error">Customer not found</div>;

  const { customer, usage, communications, riskScore } = customerData;
  const daysToRenewal = getDaysToRenewal(customer.contract_end_date);

  // Prepare chart data (last 30 days)
  const chartData = usage.slice(0, 30).reverse().map(day => ({
    date: new Date(day.metric_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    activeUsers: day.active_users,
    apiCalls: day.api_calls / 1000, // Scale down for better visualization
    adoptionScore: day.feature_adoption_score * 100
  }));

  return (
    <div className="customer-detail">
      <div style={{ marginBottom: '1rem' }}>
        <Link to="/" style={{ color: '#3498db', textDecoration: 'none' }}>← Back to Dashboard</Link>
      </div>

      <div className="customer-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1>{customer.name}</h1>
          <button 
            onClick={recalculateRisk}
            style={{
              background: '#3498db',
              color: 'white',
              border: 'none',
              padding: '0.5rem 1rem',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            Recalculate Risk
          </button>
        </div>
        
        <div className="customer-info">
          <div className="info-item">
            <div className="info-label">Industry</div>
            <div className="info-value">{customer.industry}</div>
          </div>
          <div className="info-item">
            <div className="info-label">Company Size</div>
            <div className="info-value">{customer.company_size}</div>
          </div>
          <div className="info-item">
            <div className="info-label">Contract Value</div>
            <div className="info-value">{formatCurrency(customer.contract_value)}</div>
          </div>
          <div className="info-item">
            <div className="info-label">Contract End Date</div>
            <div className="info-value">{formatDate(customer.contract_end_date)}</div>
          </div>
          <div className="info-item">
            <div className="info-label">Days to Renewal</div>
            <div className="info-value" style={{ color: daysToRenewal < 30 ? '#e74c3c' : '#333' }}>
              {daysToRenewal} days
            </div>
          </div>
          <div className="info-item">
            <div className="info-label">Account Manager</div>
            <div className="info-value">{customer.account_manager}</div>
          </div>
        </div>
      </div>

      {riskScore && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
          <div className="risk-factors">
            <h2>Renewal Risk Analysis</h2>
            <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#e74c3c', marginBottom: '1rem' }}>
              {Math.round(riskScore.renewal_risk_score * 100)}% Risk
            </div>
            <h3>Risk Factors:</h3>
            <ul className="factors-list">
              {riskScore.risk_factors.map((factor, index) => (
                <li key={index}>{factor}</li>
              ))}
              {riskScore.risk_factors.length === 0 && (
                <li style={{ color: '#27ae60' }}>No significant risk factors identified</li>
              )}
            </ul>
            <div style={{ fontSize: '0.8rem', color: '#666', marginTop: '1rem' }}>
              Last calculated: {new Date(riskScore.last_calculated).toLocaleString()}
            </div>
          </div>

          <div className="expansion-opportunities">
            <h2>Expansion Opportunities</h2>
            <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#27ae60', marginBottom: '1rem' }}>
              {Math.round(riskScore.expansion_opportunity_score * 100)}% Potential
            </div>
            <h3>Opportunities:</h3>
            <ul className="factors-list">
              {riskScore.expansion_opportunities.map((opportunity, index) => (
                <li key={index}>{opportunity}</li>
              ))}
              {riskScore.expansion_opportunities.length === 0 && (
                <li style={{ color: '#666' }}>No expansion opportunities identified</li>
              )}
            </ul>
          </div>
        </div>
      )}

      <div className="chart-container">
        <h2>Usage Trends (Last 30 Days)</h2>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip />
            <Line 
              type="monotone" 
              dataKey="activeUsers" 
              stroke="#3498db" 
              name="Active Users"
              strokeWidth={2}
            />
            <Line 
              type="monotone" 
              dataKey="apiCalls" 
              stroke="#e74c3c" 
              name="API Calls (K)"
              strokeWidth={2}
            />
            <Line 
              type="monotone" 
              dataKey="adoptionScore" 
              stroke="#27ae60" 
              name="Adoption Score %"
              strokeWidth={2}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="customers-table">
        <div className="table-header">
          <h2>Recent Communications</h2>
        </div>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Type</th>
              <th>Sentiment</th>
              <th>Summary</th>
            </tr>
          </thead>
          <tbody>
            {communications.slice(0, 10).map(comm => (
              <tr key={comm.id}>
                <td>{formatDate(comm.communication_date)}</td>
                <td style={{ textTransform: 'capitalize' }}>
                  {comm.communication_type.replace('_', ' ')}
                </td>
                <td>
                  <span style={{
                    color: comm.sentiment === 'positive' ? '#27ae60' : 
                           comm.sentiment === 'negative' ? '#e74c3c' : '#666'
                  }}>
                    {comm.sentiment}
                  </span>
                </td>
                <td>{comm.summary}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default CustomerDetail;