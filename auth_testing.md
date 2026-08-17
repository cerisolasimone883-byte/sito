# Auth Testing Playbook

## Step 1: MongoDB verification
```
mongosh
use test_database
db.users.find({role: "admin"}).pretty()
```
Verify: password_hash starts with `$2b$`, unique index on users.email.

## Step 2: API testing
```
TOKEN=$(curl -s -X POST $API/api/auth/login -H "Content-Type: application/json" \
  -d '{"email":"admin@canepacerisola.it","password":"CanepaAdmin2026"}' | python3 -c "import sys,json;print(json.load(sys.stdin)['token'])")
curl -s $API/api/auth/me -H "Authorization: Bearer $TOKEN"
```
Login returns a JWT bearer token (stored by the frontend in localStorage, sent as Authorization: Bearer header). /me returns the admin user without password_hash.

## Step 3: Negative tests
- Wrong password -> 401 "Credenziali non valide"
- Admin endpoint without token -> 401
