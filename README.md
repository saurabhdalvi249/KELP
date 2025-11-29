# CSV → JSON Converter (Node.js + Express + PostgreSQL)

This project was made to convert a CSV file into JSON objects, inserts into PostgreSQL, and prints an age-distribution report.

## 🚀 How to Run

### Put CSV file to be processed into data folder file input.csv

### 1. Install dependencies
### npm install

### 2. Copy `.env.example` → `.env`

### 3. Run SQL table creation
### psql -d mydb -f create_table.sql


### 4. Start server
### npm start


### 5. Trigger conversion
### curl -X POST http://localhost:3000/convert


CSV will be read from `CSV_PATH` in `.env`.


