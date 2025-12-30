# Coolify Deployment Guide

## Prerequisites
- Coolify instance running on your NAS
- Docker and Docker Compose support
- Domain or subdomain configured

## Environment Variables

Create these environment variables in Coolify:

### Supabase Configuration
```
SUPABASE_URL=https://your-supabase-url.supabase.co
SUPABASE_ANON_KEY=your_anon_key_here
SUPABASE_SERVICE_KEY=your_service_key_here
```

### API Configuration
```
NODE_ENV=production
PORT=3001
```

### n8n Configuration
```
N8N_WEBHOOK_URL=https://your-domain.com/n8n
N8N_BASIC_AUTH_ACTIVE=false
N8N_HOST=0.0.0.0
N8N_PORT=5678
N8N_PROTOCOL=https
```

## Service Configuration

### 1. Database (Supabase)
- **Option A**: Use Supabase Cloud
  - Create project at supabase.com
  - Run migrations from `supabase/migrations/`
  - Copy connection details to environment variables

- **Option B**: Self-hosted PostgreSQL
  - Deploy PostgreSQL container
  - Import schema from migration files
  - Update SUPABASE_URL to point to your instance

### 2. API Service
- **Build Context**: `./api`
- **Dockerfile**: `./api/Dockerfile`
- **Port**: 3001
- **Health Check**: `GET /api/dashboard`
- **Environment Variables**: All Supabase + API vars

### 3. Frontend Service
- **Build Context**: `./frontend`
- **Dockerfile**: `./frontend/Dockerfile`
- **Port**: 3000
- **Environment Variables**: 
  ```
  REACT_APP_API_URL=https://your-api-domain.com
  ```

### 4. n8n Service
- **Image**: `n8nio/n8n:latest`
- **Port**: 5678
- **Volume**: Mount `/home/node/.n8n` for persistence
- **Environment Variables**: All n8n vars above

## Domain Configuration

### Recommended Setup:
- **Frontend**: `https://renewal-sentinel.yourdomain.com`
- **API**: `https://api-renewal-sentinel.yourdomain.com`
- **n8n**: `https://n8n-renewal-sentinel.yourdomain.com`

### Nginx Proxy Configuration:
```nginx
# Frontend
server {
    listen 443 ssl;
    server_name renewal-sentinel.yourdomain.com;
    
    location / {
        proxy_pass http://frontend:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
    
    location /api {
        proxy_pass http://api:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}

# n8n
server {
    listen 443 ssl;
    server_name n8n-renewal-sentinel.yourdomain.com;
    
    location / {
        proxy_pass http://n8n:5678;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

## Deployment Steps

### 1. Prepare Repository
```bash
git clone <your-repo>
cd airr-renewal-sentinel
```

### 2. Configure Coolify Project
1. Create new project in Coolify
2. Add Git repository
3. Configure build settings:
   - **API**: Build context `./api`, Port 3001
   - **Frontend**: Build context `./frontend`, Port 3000
   - **n8n**: Use Docker image, Port 5678

### 3. Set Environment Variables
Add all environment variables listed above to each service

### 4. Configure Domains
- Assign domains to each service
- Enable SSL certificates
- Configure reverse proxy rules

### 5. Deploy Services
Deploy in this order:
1. Database (if self-hosting)
2. API service
3. Frontend service
4. n8n service

### 6. Post-Deployment Setup

#### Initialize Database:
```bash
# If using Supabase Cloud, run migrations via Supabase CLI
supabase db push

# If self-hosting, connect to PostgreSQL and run:
psql -h your-db-host -U postgres -d your-db < supabase/migrations/20240101000000_initial_schema.sql
psql -h your-db-host -U postgres -d your-db < supabase/migrations/20240101000001_seed_data.sql
```

#### Configure n8n:
1. Access n8n at your configured domain
2. Import workflow from `n8n-workflow.json`
3. Update webhook URLs to match your domains
4. Test workflow execution

#### Verify Deployment:
1. **Frontend**: Should load dashboard with customer data
2. **API**: Test endpoints at `/api/dashboard`
3. **n8n**: Workflow should execute and calculate risk scores

## Monitoring & Maintenance

### Health Checks
- **API**: `GET /api/dashboard` should return 200
- **Frontend**: Should serve React app
- **n8n**: Workflow execution logs should show success

### Logs to Monitor
- API server logs for errors
- n8n execution logs
- Database connection errors
- Frontend build/serve errors

### Backup Strategy
- Database: Regular PostgreSQL backups
- n8n: Backup `/home/node/.n8n` volume
- Application: Git repository backup

## Troubleshooting

### Common Issues:

1. **API can't connect to database**
   - Check SUPABASE_URL and keys
   - Verify network connectivity
   - Check RLS policies

2. **Frontend shows API errors**
   - Verify REACT_APP_API_URL points to correct API domain
   - Check CORS configuration
   - Verify API service is running

3. **n8n workflow fails**
   - Check webhook URLs in workflow
   - Verify API endpoints are accessible from n8n container
   - Check n8n logs for specific errors

4. **Risk calculations not updating**
   - Verify scheduled trigger is active
   - Check API /calculate-risk endpoints
   - Review database permissions

### Performance Optimization:
- Enable database connection pooling
- Configure Redis for API caching
- Set up CDN for frontend assets
- Monitor resource usage and scale as needed