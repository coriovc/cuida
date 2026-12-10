<?php
require_once __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(['ok' => false, 'error' => 'Método no permitido. Usa POST.'], 405);
}

$raw = file_get_contents('php://input');
$input = json_decode($raw ?: '', true);
if (!is_array($input)) {
    jsonResponse(['ok' => false, 'error' => 'JSON inválido.'], 400);
}

$action = $input['action'] ?? '';
$pdo = getDb();

if ($action === 'reset_all') {
    $tablesToClear = ['liquids', 'medications', 'med_schedules', 'exams', 'shifts', 'invoices'];
    foreach ($tablesToClear as $tbl) {
        $pdo->exec("DELETE FROM `{$tbl}`");
    }

    $emptyPatient = [
        'fullName' => 'Paciente',
        'age' => '',
        'birthDate' => '',
        'bloodType' => '',
        'weight' => '',
        'height' => '',
        'allergies' => '',
        'diagnoses' => '',
        'doctors' => '',
        'emergencyContacts' => '',
        'updatedBy' => (string) ($input['updatedBy'] ?? 'Sistema'),
        'updatedAt' => gmdate('c'),
    ];
    $json = json_encode($emptyPatient, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    $stmt = $pdo->prepare('
        INSERT INTO `patient_profile` (`id`, `data`)
        VALUES (\'main\', :data)
        ON DUPLICATE KEY UPDATE `data` = VALUES(`data`)
    ');
    $stmt->execute([':data' => $json]);

    jsonResponse(['ok' => true, 'patient' => $emptyPatient]);
}

if ($action === 'save_patient') {
    $payload = $input['payload'] ?? null;
    if (!is_array($payload)) {
        jsonResponse(['ok' => false, 'error' => 'Payload inválido para paciente.'], 400);
    }

    $json = json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    $stmt = $pdo->prepare('
        INSERT INTO `patient_profile` (`id`, `data`)
        VALUES (\'main\', :data)
        ON DUPLICATE KEY UPDATE `data` = VALUES(`data`)
    ');
    $stmt->execute([':data' => $json]);

    jsonResponse(['ok' => true, 'patient' => $payload]);
}

$collection = $input['collection'] ?? '';
if (!in_array($collection, ALLOWED_COLLECTIONS, true)) {
    jsonResponse(['ok' => false, 'error' => 'Colección no permitida.'], 400);
}

if ($action === 'add') {
    $payload = $input['payload'] ?? null;
    if (!is_array($payload)) {
        jsonResponse(['ok' => false, 'error' => 'Payload inválido.'], 400);
    }

    $id = !empty($payload['id']) ? (string) $payload['id'] : generateId();
    $payload['id'] = $id;
    $json = json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

    $stmt = $pdo->prepare("INSERT INTO `{$collection}` (`id`, `data`) VALUES (:id, :data)");
    $stmt->execute([':id' => $id, ':data' => $json]);

    jsonResponse(['ok' => true, 'record' => $payload]);
}

if ($action === 'update') {
    $id = (string) ($input['id'] ?? '');
    $updates = $input['payload'] ?? null;
    if ($id === '' || !is_array($updates)) {
        jsonResponse(['ok' => false, 'error' => 'ID o payload inválido.'], 400);
    }

    $stmt = $pdo->prepare("SELECT `data` FROM `{$collection}` WHERE `id` = :id LIMIT 1");
    $stmt->execute([':id' => $id]);
    $row = $stmt->fetch();

    if (!$row) {
        jsonResponse(['ok' => false, 'error' => 'Registro no encontrado.'], 404);
    }

    $existing = json_decode($row['data'], true);
    if (!is_array($existing)) {
        $existing = [];
    }

    $merged = array_merge($existing, $updates);
    $merged['id'] = $id;
    $json = json_encode($merged, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

    $upd = $pdo->prepare("UPDATE `{$collection}` SET `data` = :data WHERE `id` = :id");
    $upd->execute([':data' => $json, ':id' => $id]);

    jsonResponse(['ok' => true, 'record' => $merged]);
}

if ($action === 'delete') {
    $id = (string) ($input['id'] ?? '');
    if ($id === '') {
        jsonResponse(['ok' => false, 'error' => 'ID inválido.'], 400);
    }

    $stmt = $pdo->prepare("DELETE FROM `{$collection}` WHERE `id` = :id");
    $stmt->execute([':id' => $id]);

    jsonResponse(['ok' => true]);
}

jsonResponse(['ok' => false, 'error' => 'Acción no reconocida.'], 400);
