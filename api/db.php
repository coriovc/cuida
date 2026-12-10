<?php

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

const ALLOWED_COLLECTIONS = [
    'caregivers',
    'liquids',
    'medications',
    'med_schedules',
    'exams',
    'shifts',
    'invoices',
];

function jsonResponse(array $payload, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function getDb(): PDO
{
    static $pdo = null;
    if ($pdo !== null) {
        return $pdo;
    }

    $configPath = __DIR__ . '/config.php';
    if (!file_exists($configPath)) {
        jsonResponse([
            'ok' => false,
            'error' => 'Falta api/config.php. Copia api/config.example.php a api/config.php y configura tu base de datos MySQL.',
        ], 500);
    }

    $cfg = require $configPath;
    $host = $cfg['host'] ?? '127.0.0.1';
    $port = $cfg['port'] ?? '3306';
    $dbname = $cfg['dbname'] ?? 'cuidafamilia';
    $user = $cfg['user'] ?? 'root';
    $pass = $cfg['pass'] ?? '';
    $charset = $cfg['charset'] ?? 'utf8mb4';

    $dsn = "mysql:host={$host};port={$port};dbname={$dbname};charset={$charset}";

    try {
        $pdo = new PDO($dsn, $user, $pass, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
    } catch (PDOException $e) {
        jsonResponse([
            'ok' => false,
            'error' => 'Error de conexión a MySQL: ' . $e->getMessage(),
        ], 500);
    }

    ensureTables($pdo);
    return $pdo;
}

function ensureTables(PDO $pdo): void
{
    $tables = array_merge(ALLOWED_COLLECTIONS, ['patient_profile']);
    foreach ($tables as $table) {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS `{$table}` (
                `id` VARCHAR(64) NOT NULL PRIMARY KEY,
                `data` LONGTEXT NOT NULL,
                `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");
    }
}

function generateId(): string
{
    return bin2hex(random_bytes(8));
}
