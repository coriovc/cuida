<?php
// Copia este archivo a api/config.php para desarrollo local (Laragon).
// En producción (Spaceship), GitHub Actions genera api/config.php desde tus Secrets.

return [
    'host' => '127.0.0.1',
    'port' => '3306',
    'dbname' => 'cuidafamilia',
    'user' => 'root',
    'pass' => '',
    'charset' => 'utf8mb4',
];
