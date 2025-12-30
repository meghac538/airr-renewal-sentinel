#!/bin/bash

echo "🚀 Setting up Airr 3.0 Renewal Risk + Expansion Sentinel"
echo "=================================================="

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker and try again."
    exit 1
fi

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating .env file..."
    cp .env.example .env
    echo "⚠️  Please update .env with your Supabase credentials before continuing"
    echo "   You can get these by running: npx supabase start"
    read -p "Press Enter when you've updated .env..."
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Install API dependencies
cd api && npm install && cd ..

# Install Frontend dependencies  
cd frontend && npm install && cd ..

# Start services
echo "🐳 Starting services with Docker Compose..."
docker-compose up -d

echo "⏳ Waiting for services to start..."
sleep 10

# Check if services are running
echo "🔍 Checking service health..."

if curl -s http://localhost:5678 > /dev/null; then
    echo "✅ n8n is running at http://localhost:5678"
else
    echo "❌ n8n is not responding"
fi

if curl -s http://localhost:3001/api/dashboard > /dev/null; then
    echo "✅ API is running at http://localhost:3001"
else
    echo "❌ API is not responding"
fi

if curl -s http://localhost:3000 > /dev/null; then
    echo "✅ Frontend is running at http://localhost:3000"
else
    echo "❌ Frontend is not responding"
fi

echo ""
echo "🎉 Setup complete!"
echo ""
echo "Next steps:"
echo "1. Import n8n workflow from n8n-workflow.json"
echo "2. Configure webhook URLs in n8n"
echo "3. Access the dashboard at http://localhost:3000"
echo ""
echo "Services:"
echo "- Frontend: http://localhost:3000"
echo "- API: http://localhost:3001"
echo "- n8n: http://localhost:5678"
echo ""
echo "To stop services: docker-compose down"