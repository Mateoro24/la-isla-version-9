# Overview
This is a 3D multiplayer board game application, "Bridge Building Game," where players collaborate in teams to construct bridges from their rafts to a central island. The game incorporates dice rolling and strategic plank placement within a retro 80s arcade aesthetic, featuring neon colors, floating animations, and immersive 3D environments including animated oceans, rafts, islands, and player characters. The project aims to deliver an engaging, visually distinct multiplayer experience.

# User Preferences
Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
The application uses **React 18** with TypeScript, leveraging the **Three.js ecosystem** (@react-three/fiber, @react-three/drei, @react-three/postprocessing) for 3D rendering. **Vite** serves as the build tool, and **Tailwind CSS** with **shadcn/ui** and **Radix UI** provides styling and UI components. **Zustand** is used for client-side state management.

## Component Structure
Key components include:
- **Game Setup**: For player configuration and team assignment.
- **3D Scene Components**: Models for Ocean, Raft, Island, Plank, and Player with animations.
- **Game Logic**: Manages turn-based dice rolling, plank placement, and win condition checking.
- **UI System**: Displays game controls, progress, and player information.

## Backend Architecture
The backend is an **Express.js** server with TypeScript support. It features a **RESTful API** for game room management, including creation, listing, joining, and starting games. It uses a **memory-based storage interface** for game state.

## Database Design
The project uses **Drizzle ORM** configured for **PostgreSQL** with type-safe schema definitions, integrated with **Neon Database** for serverless connection pooling. This primarily handles user data persistence.

## Game State Management
**Zustand stores** manage game state, audio, and player information. The game implements turn-based logic with dice rolling, plank placement, team coordination, and win condition detection.

## 3D Rendering Pipeline
The 3D environment is rendered via a **Canvas-based pipeline** with shadow mapping and lighting. It supports keyboard controls, asset loading (GLTF models, textures, audio), and an animation system for floating objects, water effects, and player movements. Camera positioning is optimized for gameplay visibility.

## UI/UX Decisions
The game aims for a retro 80s arcade aesthetic with neon colors. Recent visual transformations include a "Habbo Summer Collection" theme, incorporating pixelated interfaces, authentic Habbo-style UI elements (brown/gold window frames, drop shadows), and character/furniture sprites for loading and authentication screens. Team colors are updated to match this palette.

## Feature Specifications
- **Multiplayer**: Supports both local and online multiplayer modes.
- **Online Game Ending System**: Features host-controlled game ending with voting mechanics for restarting or returning to the menu.
- **Online Team Selection**: Exclusive team selection for the current player, with waiting indicators for others.
- **Custom Asset Integration**: Uses custom illustrations including TABLA HORIZONTAL.png for planks, ISLA PEQUEÑA.png for the central island, and BALSA FINAL.png for team rafts, with team color accents and proper scaling.
- **Victory System**: Win conditions are based on the number of teams, with corresponding plank requirements.
- **Authentication**: Includes guest mode and integration with an "La Isla" branding concept, potentially with Habbo Origins for online play. Development mode allows for auto-login.
- **Game Setup**: Simplified local setup where Player 1 is the user and others are NPCs. Online setup includes room creation and joining.
- **Team Progress Display**: Toggleable display showing team progress towards the island.

# External Dependencies

## Core Framework Dependencies
- **React Three Fiber**: 3D scene graph and rendering engine.
- **Vite**: Frontend build tool and development server.
- **Express.js**: Backend web application framework.
- **TypeScript**: Type safety across frontend and backend.

## Database and ORM
- **Drizzle ORM**: Type-safe database operations and schema management.
- **Neon Database**: Serverless PostgreSQL hosting.
- **PostgreSQL**: Primary database engine for user data persistence.

## UI and Styling
- **Tailwind CSS**: Utility-first CSS framework.
- **Radix UI**: Headless component primitives for accessibility.
- **shadcn/ui**: Pre-built component library built on Radix.
- **Lucide React**: Icon library for UI elements.

## Audio and Interaction
- **Audio API**: Browser-native audio for sound effects and music.
- **React Three Drei**: Provides utilities for keyboard controls.
- **TanStack React Query**: For server state management.

## 3D Graphics and Animation
- **Three.js**: Core 3D graphics library.
- **React Three Drei**: Utility components for Three.js.
- **React Three Postprocessing**: Visual effects and shaders.
- **vite-plugin-glsl**: GLSL shader language support.