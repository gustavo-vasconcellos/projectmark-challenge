# Dynamic Knowledge Base System

A RESTful API for managing interconnected topics and resources with version control, user roles, and permissions.

## Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Start Services (Backend and MongoDB)**
   ```bash
   docker-compose up -d
   ```

3. **Run tests**
   ```bash
   npm test
   ```

### Step by Step

1. Use the create user (*POST /api/users*) endpoint so you can use other endpoints
2. Use the login (*POST /api/login?email={EMAIL}) endpoint to receive an authToken to use in other requests in the Authorization header (Bearer)
3. Now you are free to use.
  - Admin users **can use all** endpoints
  - Editor **cannot** use DELETE endpoints
  - Viewer can use **only** GET endpoint

## API Endpoints


### Authentication
- `GET /api/login` - User login
  - **Returns**: JWT token for authenticated requests
  
### Users
- `POST /api/users` - Create a new user
  - **Body**: `{ name: string, email: string, role: "Admin"|"Editor"|"Viewer" }`
- `GET /api/users` - Get all users
  - **Headers**: `Authorization: Bearer <token>`
- `GET /api/users/:id` - Get user by ID
  - **Params**: `id` (MongoDB ObjectId)
  - **Headers**: `Authorization: Bearer <token>`
- `PUT /api/users/:id` - Update user
  - **Params**: `id` (MongoDB ObjectId)
  - **Body**: `{ name?: string, email?: string, role?: "Admin"|"Editor"|"Viewer" }`
  - **Headers**: `Authorization: Bearer <token>`
- `DELETE /api/users/:id` - Delete user
  - **Params**: `id` (MongoDB ObjectId)
  - **Headers**: `Authorization: Bearer <token>`

### Topics
- `POST /api/topics` - Create a new topic
  - **Body**: `{ name: string, content: string, parentTopicId?: string }`
  - **Headers**: `Authorization: Bearer <token>`
- `GET /api/topics` - Get all topics (latest versions)
  - **Headers**: `Authorization: Bearer <token>`
- `GET /api/topics/:id` - Get topic by ID
  - **Params**: `id` (MongoDB ObjectId)
  - **Headers**: `Authorization: Bearer <token>`
- `GET /api/topics/original/:originalId` - Get latest version of topic
  - **Params**: `originalId` (Topic's original identifier)
  - **Headers**: `Authorization: Bearer <token>`
- `GET /api/topics/original/:originalId/version` - Get specific version
  - **Params**: `originalId` (Topic's original identifier)
  - **Query**: `version=<number>` (Version number to retrieve)
  - **Headers**: `Authorization: Bearer <token>`
- `GET /api/topics/original/:originalId/versions` - Get all versions
  - **Params**: `originalId` (Topic's original identifier)
  - **Headers**: `Authorization: Bearer <token>`
- `PUT /api/topics/original/:originalId` - Update topic (creates new version)
  - **Params**: `originalId` (Topic's original identifier)
  - **Body**: `{ name?: string, content?: string, parentTopicId?: string }`
  - **Headers**: `Authorization: Bearer <token>`
- `DELETE /api/topics/original/:originalId` - Delete all versions of topic
  - **Params**: `originalId` (Topic's original identifier)
  - **Headers**: `Authorization: Bearer <token>`
- `GET /api/topics/original/:originalId/subtopics` - Get topic with all subtopics recursively
  - **Params**: `originalId` (Topic's original identifier)
  - **Headers**: `Authorization: Bearer <token>`
- `GET /api/topics/original/:originalId/path` - Find shortest path between topics
  - **Params**: `originalId` (Source topic's original identifier)
  - **Query**: `to=<originalId>` (Target topic's original identifier)
  - **Headers**: `Authorization: Bearer <token>`

## Features

- **Version Control**: Updates create new versions instead of overwriting
- **Hierarchical Topics**: Parent-child topic relationships
- **Role-based Access**: Admin, Editor, Viewer permissions
- **Path Finding**: Custom BFS algorithm for topic connections
- **Recursive Retrieval**: Complete topic trees with subtopics