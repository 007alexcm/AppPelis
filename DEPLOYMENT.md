# AppPelis - Deployment Guide

Production deployment instructions for AppPelis (backend + frontend + database).

## Pre-Deployment Checklist

- [ ] All tests passing locally (see TESTING.md)
- [ ] Security audit complete (TESTING.md → Security Validation)
- [ ] Environment variables configured
- [ ] Database migrations tested
- [ ] Backup strategy in place
- [ ] Monitoring/alerting configured
- [ ] HTTPS certificates ready

## Environment Variables (Production)

```env
# Backend
NODE_ENV=production
DATABASE_URL=postgresql://user:password@db-host:5432/apppelis
REDIS_URL=redis://redis-host:6379
JWT_SECRET=<generate-strong-secret-key>  # Use: openssl rand -base64 32
TMDB_API_KEY=<your-tmdb-production-key>
API_PORT=5001
API_BASE_URL=https://api.apppelis.com

# Frontend
VITE_API_URL=https://api.apppelis.com/api/v1
VITE_ENV=production
```

## Deployment Option 1: Docker Compose (Recommended)

### Production docker-compose.yml

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:14-alpine
    environment:
      POSTGRES_USER: ${DB_USER}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: ${DB_NAME}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${DB_USER}"]
      interval: 10s
      timeout: 5s
      retries: 5
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    command: redis-server --appendonly yes --requirepass ${REDIS_PASSWORD}
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5
    restart: unless-stopped

  backend:
    image: apppelis-backend:latest
    build:
      context: ./backend
      dockerfile: Dockerfile
    environment:
      NODE_ENV: production
      DATABASE_URL: postgresql://${DB_USER}:${DB_PASSWORD}@postgres:5432/${DB_NAME}
      REDIS_URL: redis://:${REDIS_PASSWORD}@redis:6379
      JWT_SECRET: ${JWT_SECRET}
      TMDB_API_KEY: ${TMDB_API_KEY}
      API_PORT: 5001
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:5001/api/health"]
      interval: 30s
      timeout: 10s
      retries: 3

  frontend:
    image: apppelis-frontend:latest
    build:
      context: ./frontend
      dockerfile: Dockerfile
      args:
        VITE_API_URL: https://api.apppelis.com/api/v1
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "wget", "-q", "-O-", "http://localhost:3000"]
      interval: 30s
      timeout: 10s
      retries: 3

  # Nginx reverse proxy (optional but recommended)
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ./ssl:/etc/nginx/ssl:ro
    depends_on:
      - backend
      - frontend
    restart: unless-stopped

volumes:
  postgres_data:
  redis_data:
```

### Deploy with Docker Compose

```bash
# 1. Clone repository
git clone https://github.com/user/apppelis.git
cd apppelis

# 2. Create production .env
cp .env.example .env.production
nano .env.production  # Configure for production

# 3. Build images
docker-compose -f docker-compose.yml build

# 4. Run migrations
docker-compose run backend npm run migrate:up

# 5. Seed initial data (optional)
docker-compose run backend npm run seed

# 6. Start services
docker-compose up -d

# 7. Verify health
docker-compose ps
curl http://localhost:5001/api/health

# 8. View logs
docker-compose logs -f backend
docker-compose logs -f frontend
```

## Deployment Option 2: Cloud Platforms

### Heroku

```bash
# 1. Create Heroku app
heroku create apppelis

# 2. Add PostgreSQL addon
heroku addons:create heroku-postgresql:standard-0

# 3. Add Redis addon
heroku addons:create heroku-redis:premium-0

# 4. Set environment variables
heroku config:set NODE_ENV=production
heroku config:set JWT_SECRET=<secret>
heroku config:set TMDB_API_KEY=<key>

# 5. Deploy
git push heroku main

# 6. Run migrations
heroku run npm run migrate:up
```

### AWS (ECS + RDS + ElastiCache)

```bash
# 1. Create ECS cluster
aws ecs create-cluster --cluster-name apppelis-prod

# 2. Create RDS PostgreSQL instance
aws rds create-db-instance \
  --db-instance-identifier apppelis-db \
  --engine postgres \
  --allocated-storage 100 \
  --instance-class db.t3.micro

# 3. Create ElastiCache Redis cluster
aws elasticache create-cache-cluster \
  --cache-cluster-id apppelis-redis \
  --engine redis \
  --cache-node-type cache.t3.micro

# 4. Create ECS task definitions and services
# (See AWS documentation for detailed steps)

# 5. Deploy via CodePipeline or manual push
```

### Vercel + Render

**Frontend**: Deploy to Vercel
```bash
vercel deploy --prod
```

**Backend**: Deploy to Render
```bash
# Push to repo with render.yaml configuration
# Render auto-deploys on push
```

## Database Migrations (Production)

```bash
# Backup database first
pg_dump $DATABASE_URL > backup-$(date +%s).sql

# Run migrations
npm run migrate:up

# Verify data integrity
npm run verify-db
```

## SSL/HTTPS Setup

### Using Let's Encrypt + Nginx

```bash
# 1. Install certbot
apt-get install certbot python3-certbot-nginx

# 2. Get certificate
certbot certonly --nginx -d apppelis.com -d api.apppelis.com

# 3. Auto-renewal
certbot renew --dry-run  # Test
certbot renew  # Actual renewal (runs via cron daily)
```

### Nginx SSL Configuration

```nginx
server {
    listen 443 ssl http2;
    server_name api.apppelis.com;

    ssl_certificate /etc/letsencrypt/live/apppelis.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/apppelis.com/privkey.pem;

    # SSL security headers
    add_header Strict-Transport-Security "max-age=31536000" always;
    add_header X-Content-Type-Options "nosniff" always;

    location / {
        proxy_pass http://backend:5001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

## Monitoring & Logging

### Application Monitoring

```bash
# Using PM2 (on traditional VPS)
npm install -g pm2

pm2 start backend/index.js --name "apppelis-api"
pm2 start frontend (if using Node.js server)
pm2 monit

# Using Datadog/New Relic (cloud platforms)
# See service documentation
```

### Logging

```javascript
// All logs should use structured logging
logger.info('recommendation_generated', {
  userId: user.id,
  processingTimeMs: 1234,
  resultCount: 10,
  mode: 'balanced'
})
```

## Performance Optimization

### Database Query Optimization
```sql
-- Ensure indexes exist
CREATE INDEX idx_user_movie_user_id ON user_movie(user_id);
CREATE INDEX idx_user_genre_affinity ON user_genre_stats(user_id, affinity DESC);
```

### Caching Strategy
- Redis cache with 1h TTL for user profiles
- Browser cache for static assets (30 days)
- TMDB API caching (30 days)

### CDN for Frontend
```nginx
# Use CloudFront or Cloudflare
# Cache-Control: public, max-age=31536000 for assets
```

## Backup Strategy

### Automated Daily Backups

```bash
#!/bin/bash
# backup.sh

DATE=$(date +%Y-%m-%d)
BACKUP_DIR="/backups"

# PostgreSQL backup
pg_dump $DATABASE_URL | gzip > $BACKUP_DIR/apppelis-db-$DATE.sql.gz

# Upload to S3
aws s3 cp $BACKUP_DIR/apppelis-db-$DATE.sql.gz \
  s3://apppelis-backups/postgres/

# Retention: Keep last 30 days
find $BACKUP_DIR -name "apppelis-db-*.sql.gz" -mtime +30 -delete
```

### Cron Schedule
```bash
0 2 * * * /home/user/backup.sh  # Run daily at 2 AM
```

## Monitoring & Alerting

### Key Metrics to Monitor

- API response time (target: < 2s for recommendations)
- Error rate (target: < 0.1%)
- Database connection pool utilization
- Redis memory usage
- CPU/Memory usage

### Alert Thresholds

```
- Recommendation generation time > 3s → WARNING
- Error rate > 1% → CRITICAL
- Database connections > 80 → WARNING
- Redis memory > 90% → WARNING
- API down > 1min → CRITICAL
```

## Troubleshooting

### Database Connection Issues
```bash
# Check connection string
echo $DATABASE_URL

# Test connection
psql $DATABASE_URL -c "SELECT 1"

# Check connection pool status
curl http://localhost:5001/api/health
```

### High Memory Usage
```bash
# Check Redis memory
redis-cli INFO memory

# Clear cache if needed
redis-cli FLUSHALL

# Monitor Node.js heap
node --expose-gc index.js
```

### Slow Recommendations
```bash
# Check slow queries
EXPLAIN ANALYZE SELECT ... FROM user_genre_stats;

# Check cache hit rate
GET /api/health -> Check cache stats

# Profile recommendation endpoint
npm run profile
```

## Rollback Procedure

```bash
# If new version has issues:

# 1. Revert docker image
docker-compose down
docker image rm apppelis-backend:latest
git checkout <previous-tag>
docker-compose up -d

# 2. Revert database (if needed)
psql $DATABASE_URL < backup-<date>.sql

# 3. Notify stakeholders
# Post mortem within 24 hours
```

## Production Checklist

- [ ] Environment variables configured securely
- [ ] Database backups automated and tested
- [ ] SSL certificates installed and auto-renewing
- [ ] Monitoring and alerting configured
- [ ] Log aggregation set up (ELK, Splunk, etc.)
- [ ] Rate limiting enabled
- [ ] CORS properly configured for frontend domain
- [ ] API versioning strategy documented
- [ ] Disaster recovery plan created
- [ ] Team trained on deployment process

## Security Hardening

1. **Network Security**
   - Only expose ports 80/443
   - Use VPN for admin access
   - Enable DDoS protection (Cloudflare)

2. **Database Security**
   - Encrypt connections (SSL)
   - Regular security updates
   - Least privilege database user

3. **Application Security**
   - No secrets in code
   - Regular security audits
   - Keep dependencies updated
   - Use HTTPS everywhere

4. **Monitoring**
   - Log all authentication attempts
   - Alert on failed login attempts
   - Monitor for suspicious queries

## Support & Escalation

For production issues:
1. Check monitoring dashboard
2. Review application logs
3. Check database status
4. Review recent deployments
5. Contact on-call engineer

---

**Version**: 1.0.0
**Last Updated**: 2026-02-18
**Maintainer**: DevOps Team
