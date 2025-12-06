#!/bin/bash

echo "🚀 Setting up Auth Workspace Core..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js version 18+ is required. Current version: $(node -v)"
    exit 1
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Setup backend
echo "🔧 Setting up backend..."
cd packages/backend
npm install

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    cp .env.example .env
    echo "✅ Created .env file in packages/backend"
    echo "⚠️  Please update the DATABASE_URL and REDIS_URL in packages/backend/.env"
fi

# Setup frontend
echo "🎨 Setting up frontend..."
cd ../frontend
npm install

# Go back to root
cd ../..

echo "✅ Setup complete!"
echo ""
echo "🏃‍♂️ To start development:"
echo "   1. Start PostgreSQL and Redis (or use docker-compose up)"
echo "   2. Run database migrations: cd packages/backend && npm run db:migrate"
echo "   3. Start development servers: npm run dev"
echo ""
echo "📚 For more information, see README.md"