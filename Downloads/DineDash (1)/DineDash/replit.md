# FoodieExpress - Food Delivery Platform

## Overview

FoodieExpress is a comprehensive food delivery web application that connects customers with restaurants. The platform enables users to browse menus, place orders, track deliveries, and leave reviews. It features an admin dashboard for managing restaurants, menu items, orders, and user accounts.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Static Web Pages**: Traditional HTML pages served statically via Express
- **Vanilla JavaScript**: Client-side functionality without frameworks
- **Bootstrap Dark Theme**: UI styling with responsive design
- **Font Awesome**: Icon library for visual elements
- **Local Storage**: Client-side cart persistence and user session management

### Backend Architecture
- **Express.js Server**: RESTful API backend on port 8000
- **File-based Data Storage**: JSON files for persistent data storage instead of traditional databases
- **JWT Authentication**: Token-based authentication with bcryptjs for password hashing
- **Route-based Architecture**: Modular routing system with separate route handlers
- **Middleware Pattern**: Custom authentication and admin authorization middleware

### Data Storage Design
- **JSON File Storage**: All data persisted in `/data` directory as JSON files
- **Data Models**: Separate files for users, restaurants, menu items, orders, and reviews
- **File-based CRUD**: Custom data access layer with read/write operations
- **Auto-initialization**: Server creates data files and directories on startup

### Authentication & Authorization
- **JWT Tokens**: Stateless authentication with 24-hour expiration
- **Role-based Access**: Three user roles (customer, admin) with different permissions
- **Password Security**: bcryptjs hashing with salt rounds
- **Session Management**: Client-side token storage with automatic header injection

### API Structure
- **RESTful Endpoints**: Standard HTTP methods for CRUD operations
- **Route Modules**: Organized by resource (auth, restaurants, menu, orders, admin, reviews)
- **Error Handling**: Consistent error responses across all endpoints
- **Request Validation**: Input validation and sanitization

### Key Features Implementation
- **Cart Management**: Client-side cart with localStorage persistence
- **Order Processing**: Multi-step checkout with delivery tracking
- **Review System**: Rating and comment functionality for restaurants and menu items
- **Admin Dashboard**: Comprehensive management interface for all platform resources
- **Search & Filtering**: Dynamic filtering for restaurants, menu items, and orders

## External Dependencies

### Core Backend Dependencies
- **Express.js**: Web framework for REST API development
- **bcryptjs**: Password hashing and security
- **jsonwebtoken**: JWT token generation and verification
- **cors**: Cross-origin resource sharing middleware

### Frontend Dependencies
- **Bootstrap**: CSS framework with dark theme variant
- **Font Awesome**: Icon library for UI elements
- **Native Browser APIs**: Fetch API, localStorage, DOM manipulation

### Development Tools
- **Node.js**: Runtime environment
- **npm**: Package management
- **JSON**: Data serialization format for file storage

Note: The application uses a file-based storage system instead of traditional databases, making it self-contained without external database dependencies. All data persistence is handled through JSON files managed by a custom data access layer.

## Recent Changes (August 20, 2025)

### Critical Bug Fix
- **Express Compatibility**: Fixed application startup failure by downgrading from Express 5.x to Express 4.x due to path-to-regexp breaking changes
- **Route Resolution**: All Express route handlers now working correctly with stable Express 4.18.2

### Sample Data Implementation
- **Restaurants**: Added 3 sample restaurants (Pizza Palace, Burger Kingdom, Sushi Zen) with complete profiles
- **Menu Items**: Added 9 menu items across different categories (Pizza, Burgers, Sushi, Salads, Sides, Soups)
- **Reviews**: Added 4 sample reviews for restaurants and menu items with ratings and comments
- **Application Status**: Both backend (port 8000) and frontend (port 5000) servers running successfully