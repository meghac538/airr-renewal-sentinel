-- Create customers table
CREATE TABLE customers (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    company_size TEXT CHECK (company_size IN ('small', 'medium', 'large', 'enterprise')),
    industry TEXT NOT NULL,
    contract_value DECIMAL(10,2) NOT NULL,
    contract_start_date DATE NOT NULL,
    contract_end_date DATE NOT NULL,
    account_manager TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create usage_metrics table
CREATE TABLE usage_metrics (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
    metric_date DATE NOT NULL,
    active_users INTEGER DEFAULT 0,
    api_calls INTEGER DEFAULT 0,
    data_processed_gb DECIMAL(10,2) DEFAULT 0,
    support_tickets INTEGER DEFAULT 0,
    feature_adoption_score DECIMAL(3,2) DEFAULT 0 CHECK (feature_adoption_score >= 0 AND feature_adoption_score <= 1),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(customer_id, metric_date)
);

-- Create risk_scores table
CREATE TABLE risk_scores (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
    renewal_risk_score DECIMAL(3,2) NOT NULL CHECK (renewal_risk_score >= 0 AND renewal_risk_score <= 1),
    expansion_opportunity_score DECIMAL(3,2) NOT NULL CHECK (expansion_opportunity_score >= 0 AND expansion_opportunity_score <= 1),
    risk_factors JSONB DEFAULT '[]',
    expansion_opportunities JSONB DEFAULT '[]',
    last_calculated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create communication_logs table
CREATE TABLE communication_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
    communication_type TEXT CHECK (communication_type IN ('email', 'call', 'meeting', 'support_ticket')),
    sentiment TEXT CHECK (sentiment IN ('positive', 'neutral', 'negative')),
    summary TEXT,
    communication_date TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE risk_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE communication_logs ENABLE ROW LEVEL SECURITY;

-- Create policies (for demo, allowing all operations)
CREATE POLICY "Allow all operations on customers" ON customers FOR ALL USING (true);
CREATE POLICY "Allow all operations on usage_metrics" ON usage_metrics FOR ALL USING (true);
CREATE POLICY "Allow all operations on risk_scores" ON risk_scores FOR ALL USING (true);
CREATE POLICY "Allow all operations on communication_logs" ON communication_logs FOR ALL USING (true);

-- Create indexes for performance
CREATE INDEX idx_customers_contract_end_date ON customers(contract_end_date);
CREATE INDEX idx_usage_metrics_customer_date ON usage_metrics(customer_id, metric_date);
CREATE INDEX idx_risk_scores_customer ON risk_scores(customer_id);
CREATE INDEX idx_communication_logs_customer_date ON communication_logs(customer_id, communication_date);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Add triggers
CREATE TRIGGER update_customers_updated_at BEFORE UPDATE ON customers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_risk_scores_updated_at BEFORE UPDATE ON risk_scores FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();