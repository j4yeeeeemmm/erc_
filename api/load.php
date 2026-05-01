<?php
header('Content-Type: application/json');

$file = __DIR__ . '/../documents.json';

if (!file_exists($file)) {
    echo json_encode([
        "resolutions" => [],
        "orders" => [],
        "decisions" => []
    ]);
    exit;
}

echo file_get_contents($file);