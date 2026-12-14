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

### 2. Backend Setup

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

### 3. Frontend Setup

Open another terminal from the project root and navigate to the frontend directory.

```bash
cd frontend
npm install
npm run dev
```

The frontend should be configured to communicate with the backend API.

### 4. TypeScript Check

From the backend directory:

```bash
npx tsc --noEmit
```

