# Overview

This is a full-stack e-commerce application for LED products and electrical components, designed for contractors and electrical professionals. The application features a modern React frontend with a Node.js/Express backend, using PostgreSQL as the primary database with Drizzle ORM for data management. The system includes comprehensive product management, shopping cart functionality, order processing, and admin capabilities.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Components**: Radix UI primitives with shadcn/ui component library for consistent design
- **Styling**: Tailwind CSS with CSS variables for theming and dark mode support
- **State Management**: TanStack Query (React Query) for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Hookform Resolvers for validation

## Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **Database ORM**: Drizzle ORM with PostgreSQL driver (@neondatabase/serverless)
- **Authentication**: Replit Auth (OIDC) - customers create accounts on-site without Replit accounts
- **Session Storage**: PostgreSQL-backed sessions using connect-pg-simple
- **API Design**: RESTful endpoints with comprehensive error handling

## Database Schema
- **Users**: Profile management with admin role support
- **Categories**: Product categorization with slug-based routing
- **Products**: Complete product information including SKU, pricing, stock management
- **Orders**: Order processing with order items for detailed tracking
- **Cart Items**: Persistent shopping cart functionality
- **Sessions**: Secure session storage for authentication
- **Newsletter**: Email subscription management

## Authentication & Authorization
- **Provider**: Replit Auth - OpenID Connect (OIDC) integration for customer accounts
- **Account Creation**: Customers create accounts directly on the site (no Replit account required)
- **Login Methods**: Email/password, Google, GitHub, X (Twitter), and Apple
- **Session Management**: Express sessions with PostgreSQL storage
- **Security**: HTTP-only cookies, CSRF protection, secure session configuration
- **Role-Based Access**: Admin/user role differentiation with protected routes

## Key Features
- **Product Catalog**: Searchable product listings with category filtering
- **Shopping Cart**: Persistent cart with quantity management
- **Order Management**: Complete order lifecycle from cart to completion
- **Admin Panel**: Product and category management for administrators
- **Responsive Design**: Mobile-first approach with desktop optimization
- **Payment Processing**: Square Web Payments SDK integration (configured but not fully implemented)
- **Interactive LED Controller**: Professional DMX-style lighting controller with real-time website color control, industry-standard presets (2700K-6000K), RGB controls, and persistent settings - showcasing Electronic FX's LED expertise through immersive user experience

# External Dependencies

## Database
- **Neon Database**: Serverless PostgreSQL hosting
- **Connection**: WebSocket-based connection pooling for serverless environments

## Authentication
- **Replit Auth**: OAuth 2.0 / OpenID Connect integration
- **Session Storage**: PostgreSQL-based session persistence

## UI Libraries
- **Radix UI**: Accessible component primitives for complex UI elements
- **Lucide React**: Icon library for consistent iconography
- **Tailwind CSS**: Utility-first CSS framework

## Development Tools
- **Vite**: Fast build tool with hot module replacement
- **TypeScript**: Type safety across frontend and backend
- **ESBuild**: Production bundling for server-side code

## Payment Processing
- **Square**: Payment processing infrastructure (configured for future implementation)
- **Environment**: Supports both sandbox and production modes

## Validation & Forms
- **Zod**: Schema validation for API requests and responses
- **Drizzle-Zod**: Integration between Drizzle schemas and Zod validation
- **React Hook Form**: Form state management and validation