<?php
declare(strict_types=1);

date_default_timezone_set('Asia/Karachi');

const DB_HOST = '127.0.0.1';
const DB_PORT = '3306';
const DB_NAME = 'sherwani_brands_collection';
const DB_USER = 'root';
const DB_PASS = '';

function db(bool $withDatabase = true): PDO
{
    static $connections = [];
    $key = $withDatabase ? 'database' : 'server';
    if (isset($connections[$key])) return $connections[$key];
    $dsn = 'mysql:host=' . DB_HOST . ';port=' . DB_PORT . ($withDatabase ? ';dbname=' . DB_NAME : '') . ';charset=utf8mb4';
    $connections[$key] = new PDO($dsn, DB_USER, DB_PASS, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    $connections[$key]->exec("SET time_zone = '+05:00'");
    return $connections[$key];
}
