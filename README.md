# Agency OS Dashboard - Full Stack with PHP & MySQL

This version of the Agency OS Dashboard is a full-stack application. The frontend is built with React and TypeScript, and the backend is a PHP API connected to a MySQL database.

## Prerequisites

1.  **Web Server with PHP:** You need a local web server environment like XAMPP, WAMP, or MAMP that supports PHP. This will be used to run the backend API.
2.  **MySQL Database:** Your server environment should include a MySQL database (like MariaDB in XAMPP).
3.  **Database Schema:** You must create a database and import the schema provided in the previous step. The schema includes tables for `clients`, `projects`, `tasks`, etc.

## Setup Instructions

### 1. Backend & Database Setup

1.  **Place API Files:**
    *   Take the `api` folder from the project and place it inside the root directory of your web server. For XAMPP, this is typically the `htdocs` folder. The final path should look something like `C:/xampp/htdocs/api/`.

2.  **Create the Database:**
    *   Open your database management tool (e.g., phpMyAdmin, usually accessible at `http://localhost/phpmyadmin`).
    *   Create a new database. Let's name it `agency_os`.
    *   Import the SQL schema provided in the previous step into this new database. This will create all the necessary tables.

3.  **Configure Database Connection:**
    *   Open the `api/db.php` file in a code editor.
    *   You **MUST** update the database credentials at the top of the file to match your own setup.

    ```php
    // api/db.php

    $host = 'localhost';
    $dbname = 'agency_os'; // The name of the database you created.
    $user = 'root';      // Your database username (default for XAMPP is 'root').
    $pass = '';          // Your database password (default for XAMPP is empty).
    ```

4.  **Test the API:**
    *   Start your Apache and MySQL services from your server control panel (e.g., XAMPP Control Panel).
    *   Open your web browser and go to `http://localhost/api/index.php?resource=all_data`.
    *   You should see a JSON response containing empty arrays for `clients`, `projects`, etc. This confirms your API is connected to the database.

### 2. Frontend Setup

The frontend is designed to work in a development environment where it can make requests to the PHP backend. The current React app is already configured to make requests to `/api/index.php`.

When you run the React application, it will now fetch all its data from your local PHP server and database.

### How It Works

*   The React application (`App.tsx`) now makes `fetch` requests to your local PHP API (`http://localhost/api/index.php`).
*   The PHP API (`index.php`) receives these requests, connects to your MySQL database (`db.php`), performs the required actions (SELECT, INSERT, UPDATE), and returns the data as JSON.
*   The React app receives this JSON data and updates its state, re-rendering the UI to show your live data. All changes you make in the app (like adding a client) are now permanently saved in your database.
