## Installation and Setup

### Prerequisites

- Node.js
- npm
- PostgreSQL
- Git

### 1. Clone the repository

```bash
git clone git@github.com:parimal00/ticket-booking-system.git

cd ticket-booking-system
```

### 2. Install dependencies

Run this from the project root. This installs dependencies for all workspaces.

```bash
npm install
```

### 3. Build the shared package

The backend and frontend depend on the shared package, so build it first.

```bash
npm run build:shared
```

### 4. Backend Setup

```bash
cd backend
npm install
```

Create your .env file from the example configuration:

```bash
cp .env.example .env
```

Configure the backend environment variables according to the example environment configuration.

Create the PostgreSQL database, then run the migrations:

```bash
npm run migrate:up
```

Start the development server:

```bash
npm run dev
```

Run the seed 
```bash
npm run seed
```

### 5. Frontend Setup

Open a new terminal and navigate to the project root (ticket-booking-system).

Then navigate to the frontend directory:

```bash
cd frontend
npm install
```

Create your frontend environment file:

```bash
cp .env.example .env
```

Update VITE_API_URL in the .env file 

Start the frontend:

```bash
npm run dev
```

### 6. TypeScript Check

From the backend directory:

```bash
npx tsc --noEmit
```

