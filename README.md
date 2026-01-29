# WhatsApp Bulk Number Verification System

A production-ready system for verifying up to 1,000,000 WhatsApp phone numbers using the official WhatsApp Business Cloud API.

## Features

- ✅ Upload CSV files with up to 1M phone numbers
- ✅ Automatic E.164 phone number normalization
- ✅ Deduplication before processing
- ✅ Rate-limited batch processing
- ✅ Real-time progress tracking
- ✅ Resume capability for interrupted jobs
- ✅ Downloadable CSV results
- ✅ Clean, minimal dashboard
- ✅ Basic authentication

## Tech Stack

### Backend (Node.js)
- **Next.js 16** - API routes and server-side rendering
- **Prisma** - Database ORM
- **PostgreSQL** - Data storage
- **p-queue** - Rate-limiting and concurrency control
- **libphonenumber-js** - Phone number validation and normalization
- **axios** - HTTP client for WhatsApp API

### Frontend
- **Next.js 16** - React framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling

### Why Node.js?

1. **Superior async I/O** - Perfect for handling thousands of concurrent API requests
2. **Native concurrency** - Event loop handles parallel requests efficiently
3. **Excellent rate-limiting libraries** - p-queue provides precise control
4. **Fast CSV processing** - Streaming support for large files
5. **Memory efficient** - Better than Python for I/O-bound operations
6. **Production-ready** - Proven at scale for API-heavy workloads

## Architecture

```
┌─────────────┐
│   Next.js   │
│  Frontend   │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   Next.js   │
│  API Routes │
└──────┬──────┘
       │
       ├──────► Job Processor (Queue-based)
       │
       ├──────► WhatsApp Service (Rate-limited)
       │
       └──────► PostgreSQL Database
                      │
                      ├── Jobs
                      └── PhoneNumbers
```

## Database Schema

### Job Table
- `id` - Unique job identifier
- `fileName` - Original CSV filename
- `totalNumbers` - Total numbers to process
- `processed` - Numbers processed so far
- `successful` - Successfully verified numbers
- `failed` - Failed verifications
- `status` - pending | processing | completed | failed | paused
- `createdAt` - Job creation timestamp
- `completedAt` - Job completion timestamp

### PhoneNumber Table
- `id` - Unique record identifier
- `jobId` - Foreign key to Job
- `phoneNumber` - Original phone number
- `normalizedNumber` - E.164 formatted number
- `hasWhatsApp` - Boolean result
- `status` - pending | processing | completed | failed
- `errorMessage` - Error details if failed
- `checkedAt` - Verification timestamp

## Setup Instructions

### 1. Prerequisites

- Node.js 18+ installed
- PostgreSQL database
- WhatsApp Business Cloud API credentials

### 2. Get WhatsApp API Credentials

1. Go to [Meta for Developers](https://developers.facebook.com/)
2. Create a new app or use existing
3. Add WhatsApp product
4. Get your:
   - Access Token
   - Phone Number ID
   - Business Account ID

### 3. Install Dependencies

```bash
cd whats-app
npm install
```

### 4. Configure Environment

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```env
# WhatsApp Business Cloud API
WHATSAPP_ACCESS_TOKEN=your_access_token_here
WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id_here
WHATSAPP_BUSINESS_ACCOUNT_ID=your_business_account_id_here

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/whatsapp_verification

# Authentication
AUTH_USERNAME=admin
AUTH_PASSWORD=change_this_password

# API Configuration
MAX_CONCURRENT_REQUESTS=10
BATCH_SIZE=100
RATE_LIMIT_PER_SECOND=10
```

### 5. Setup Database

```bash
npx prisma generate
npx prisma db push
```

### 6. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Usage

### 1. Login
- Default credentials: `admin` / `admin` (change in `.env`)

### 2. Upload CSV
- CSV must have a column named `phone_number`, `phone`, or `number`
- Example CSV:
  ```csv
  phone_number
  +1234567890
  +9876543210
  ```

### 3. Start Processing
- Click "Start Processing" on the job
- Monitor real-time progress
- System handles rate limits automatically

### 4. Download Results
- Once completed, click "Download Results"
- CSV format: `phone_number,whatsapp_exists`
- Values: `yes`, `no`, or `error`

## Rate Limiting & Performance

### WhatsApp API Limits
- Default: 80 requests/second per phone number
- Configurable via environment variables

### Recommended Settings for 1M Numbers

```env
MAX_CONCURRENT_REQUESTS=20
BATCH_SIZE=100
RATE_LIMIT_PER_SECOND=50
```

### Estimated Processing Time

- **1M numbers** at 50 req/sec = ~5.5 hours
- Adjust `RATE_LIMIT_PER_SECOND` based on your API tier

## Deployment

### Docker Deployment

Create `Dockerfile`:

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npx prisma generate
RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
```

Build and run:

```bash
docker build -t whatsapp-verification .
docker run -p 3000:3000 --env-file .env whatsapp-verification
```

### Cloud Deployment (Vercel)

```bash
npm install -g vercel
vercel
```

Add environment variables in Vercel dashboard.

### Database Hosting

- **Vercel Postgres** - Easy integration
- **Supabase** - Free tier available
- **Railway** - Simple PostgreSQL hosting
- **AWS RDS** - Production-grade

## Cost Estimation

### WhatsApp API Costs
- **Free tier**: 1,000 conversations/month
- **Paid**: ~$0.005 per conversation
- **Lookup only**: Usually free or minimal cost

### For 1M Lookups
- Check Meta's current pricing
- Typically free for contact verification
- Estimated: $0 - $50 depending on tier

### Infrastructure Costs
- **Vercel**: Free tier sufficient for testing
- **Database**: $5-20/month (Supabase/Railway)
- **Total**: ~$5-70/month

## Security & Compliance

### Security Measures
- Basic authentication for dashboard
- Environment variables for secrets
- No data stored beyond verification results
- HTTPS required in production

### WhatsApp Policy Compliance
- ✅ Uses official Cloud API
- ✅ No scraping or automation
- ✅ Respects rate limits
- ✅ Lookup only (no messaging)
- ✅ One-time verification use case

### Data Privacy
- Phone numbers stored temporarily
- Results downloadable and deletable
- No third-party data sharing
- GDPR-friendly architecture

## Troubleshooting

### "Rate limit exceeded"
- Reduce `RATE_LIMIT_PER_SECOND` in `.env`
- Check WhatsApp API tier limits

### "Invalid phone number"
- Ensure numbers are in international format
- System auto-normalizes to E.164

### "Database connection failed"
- Verify `DATABASE_URL` in `.env`
- Check PostgreSQL is running

### Job stuck in "processing"
- Check server logs
- Restart job processor
- Resume from last checkpoint

## API Endpoints

### Authentication
- `POST /api/auth` - Login

### Jobs
- `GET /api/jobs` - List all jobs
- `GET /api/jobs/[jobId]/status` - Get job status
- `POST /api/jobs/[jobId]/start` - Start processing
- `GET /api/jobs/[jobId]/download` - Download results

### Upload
- `POST /api/upload` - Upload CSV and create job

## Development

### Project Structure
```
whats-app/
├── src/
│   ├── app/
│   │   ├── api/          # API routes
│   │   ├── layout.tsx    # Root layout
│   │   └── page.tsx      # Main page
│   ├── components/       # React components
│   └── lib/              # Business logic
│       ├── prisma.ts     # Database client
│       ├── whatsapp.ts   # WhatsApp API service
│       ├── job-processor.ts  # Job processing
│       ├── phone-utils.ts    # Phone validation
│       └── csv-processor.ts  # CSV handling
├── prisma/
│   └── schema.prisma     # Database schema
└── .env                  # Environment variables
```

### Adding Features

1. **Email notifications**: Add nodemailer
2. **Webhook support**: Add webhook endpoints
3. **Multi-user**: Add user authentication
4. **Scheduling**: Add cron jobs
5. **Analytics**: Add dashboard metrics

## Support

For issues or questions:
1. Check WhatsApp API documentation
2. Review error logs
3. Verify environment configuration
4. Check database connectivity

## License

MIT License - Use freely for commercial or personal projects.
