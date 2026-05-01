<?php
header('Content-Type: application/json');

$file = __DIR__ . '/../documents.json';

$input = file_get_contents('php://input');
$data  = json_decode($input, true);

if (!is_array($data)) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Invalid JSON"
    ]);
    exit;
}

$fp = fopen($file, 'w');
if (!$fp) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "Cannot write file"
    ]);
    exit;
}

flock($fp, LOCK_EX);
fwrite($fp, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
flock($fp, LOCK_UN);
fclose($fp);

echo json_encode([
    "success" => true
]);