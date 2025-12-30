-- Insert sample customers
INSERT INTO customers (name, email, company_size, industry, contract_value, contract_start_date, contract_end_date, account_manager) VALUES
('TechCorp Solutions', 'admin@techcorp.com', 'enterprise', 'Technology', 250000.00, '2023-01-15', '2024-01-15', 'Sarah Johnson'),
('HealthFirst Medical', 'contact@healthfirst.com', 'large', 'Healthcare', 180000.00, '2023-03-01', '2024-03-01', 'Mike Chen'),
('EduLearn Academy', 'info@edulearn.com', 'medium', 'Education', 75000.00, '2023-06-01', '2024-06-01', 'Lisa Rodriguez'),
('RetailMax Inc', 'support@retailmax.com', 'large', 'Retail', 120000.00, '2023-02-15', '2024-02-15', 'David Kim'),
('StartupXYZ', 'hello@startupxyz.com', 'small', 'Technology', 25000.00, '2023-08-01', '2024-08-01', 'Sarah Johnson'),
('ManufacturePro', 'admin@manufacturepro.com', 'enterprise', 'Manufacturing', 300000.00, '2023-01-01', '2024-01-01', 'Mike Chen'),
('FinanceSecure', 'contact@financesecure.com', 'large', 'Finance', 200000.00, '2023-04-01', '2024-04-01', 'Lisa Rodriguez'),
('NonProfitGood', 'info@nonprofitgood.org', 'medium', 'Non-Profit', 45000.00, '2023-07-01', '2024-07-01', 'David Kim');

-- Insert usage metrics for the last 90 days
WITH customer_ids AS (
    SELECT id, name FROM customers
),
date_series AS (
    SELECT generate_series(
        CURRENT_DATE - INTERVAL '90 days',
        CURRENT_DATE - INTERVAL '1 day',
        INTERVAL '1 day'
    )::date AS metric_date
)
INSERT INTO usage_metrics (customer_id, metric_date, active_users, api_calls, data_processed_gb, support_tickets, feature_adoption_score)
SELECT 
    c.id,
    d.metric_date,
    -- Simulate realistic usage patterns with some randomness
    CASE 
        WHEN c.name = 'TechCorp Solutions' THEN 150 + (RANDOM() * 50)::INTEGER
        WHEN c.name = 'HealthFirst Medical' THEN 80 + (RANDOM() * 30)::INTEGER
        WHEN c.name = 'EduLearn Academy' THEN 25 + (RANDOM() * 15)::INTEGER
        WHEN c.name = 'RetailMax Inc' THEN 60 + (RANDOM() * 25)::INTEGER
        WHEN c.name = 'StartupXYZ' THEN 5 + (RANDOM() * 10)::INTEGER
        WHEN c.name = 'ManufacturePro' THEN 200 + (RANDOM() * 75)::INTEGER
        WHEN c.name = 'FinanceSecure' THEN 100 + (RANDOM() * 40)::INTEGER
        ELSE 20 + (RANDOM() * 10)::INTEGER
    END as active_users,
    CASE 
        WHEN c.name = 'TechCorp Solutions' THEN 50000 + (RANDOM() * 20000)::INTEGER
        WHEN c.name = 'HealthFirst Medical' THEN 30000 + (RANDOM() * 15000)::INTEGER
        WHEN c.name = 'EduLearn Academy' THEN 8000 + (RANDOM() * 5000)::INTEGER
        WHEN c.name = 'RetailMax Inc' THEN 25000 + (RANDOM() * 10000)::INTEGER
        WHEN c.name = 'StartupXYZ' THEN 2000 + (RANDOM() * 3000)::INTEGER
        WHEN c.name = 'ManufacturePro' THEN 75000 + (RANDOM() * 30000)::INTEGER
        WHEN c.name = 'FinanceSecure' THEN 40000 + (RANDOM() * 20000)::INTEGER
        ELSE 5000 + (RANDOM() * 3000)::INTEGER
    END as api_calls,
    (RANDOM() * 100)::DECIMAL(10,2) as data_processed_gb,
    CASE 
        WHEN RANDOM() < 0.1 THEN (RANDOM() * 3)::INTEGER
        ELSE 0
    END as support_tickets,
    (0.3 + RANDOM() * 0.7)::DECIMAL(3,2) as feature_adoption_score
FROM customer_ids c
CROSS JOIN date_series d;

-- Insert communication logs
INSERT INTO communication_logs (customer_id, communication_type, sentiment, summary, communication_date) 
SELECT 
    c.id,
    (ARRAY['email', 'call', 'meeting', 'support_ticket'])[floor(random() * 4 + 1)] as communication_type,
    (ARRAY['positive', 'neutral', 'negative'])[floor(random() * 3 + 1)] as sentiment,
    CASE 
        WHEN random() < 0.3 THEN 'Discussed contract renewal and expansion opportunities'
        WHEN random() < 0.6 THEN 'Regular check-in call, customer satisfied with service'
        WHEN random() < 0.8 THEN 'Support ticket resolved, minor technical issue'
        ELSE 'Product demo for new features'
    END as summary,
    CURRENT_DATE - (random() * 30)::INTEGER as communication_date
FROM customers c, generate_series(1, 3) as series;