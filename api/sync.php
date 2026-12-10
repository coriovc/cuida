<?php
require_once __DIR__ . '/db.php';

$pdo = getDb();

$defaultCaregivers = [
    ['name' => 'María', 'role' => 'Hija / Principal', 'pin' => '1234', 'color' => '#1C8A9E'],
    ['name' => 'Carlos', 'role' => 'Hijo', 'pin' => '2580', 'color' => '#E68A3E'],
    ['name' => 'Ana', 'role' => 'Cuidadora', 'pin' => '0000', 'color' => '#7C65B5'],
];

$defaultPatient = [
    'fullName' => 'Martín Gómez',
    'age' => '74 años',
    'birthDate' => '1952-04-18',
    'bloodType' => 'A+',
    'weight' => '72 kg',
    'height' => '1.70 m',
    'allergies' => 'Penicilina, Mariscos',
    'diagnoses' => 'Hipertensión Arterial, Diabetes Tipo 2 controlada',
    'doctors' => "Dr. Ricardo Silva (Cardiólogo) - 0414-555-0192\nDra. Elena Rojas (Internista) - 0412-555-0831",
    'emergencyContacts' => "María Gómez (Hija) - 0414-555-1234\nAmbulancia / Emergencias - 911",
    'updatedBy' => 'Sistema',
    'updatedAt' => gmdate('c'),
];

// Semilla inicial de cuidadores si la tabla está vacía
$cgCount = (int) $pdo->query('SELECT COUNT(*) FROM `caregivers`')->fetchColumn();
if ($cgCount === 0) {
    $stmt = $pdo->prepare('INSERT INTO `caregivers` (`id`, `data`) VALUES (:id, :data)');
    foreach ($defaultCaregivers as $cg) {
        $id = generateId();
        $cg['id'] = $id;
        $cg['createdBy'] = 'Sistema';
        $cg['createdAt'] = gmdate('c');
        $stmt->execute([
            ':id' => $id,
            ':data' => json_encode($cg, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        ]);
    }
}

// Semilla inicial de ficha del paciente si no existe
$ptCount = (int) $pdo->query("SELECT COUNT(*) FROM `patient_profile` WHERE `id` = 'main'")->fetchColumn();
if ($ptCount === 0) {
    $stmt = $pdo->prepare('INSERT INTO `patient_profile` (`id`, `data`) VALUES (:id, :data)');
    $stmt->execute([
        ':id' => 'main',
        ':data' => json_encode($defaultPatient, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
    ]);
}

function fetchCollection(PDO $pdo, string $table): array
{
    $rows = $pdo->query("SELECT `id`, `data` FROM `{$table}` ORDER BY `created_at` DESC")->fetchAll();
    $items = [];
    foreach ($rows as $row) {
        $decoded = json_decode($row['data'], true);
        if (is_array($decoded)) {
            $decoded['id'] = $row['id'];
            $items[] = $decoded;
        }
    }
    return $items;
}

$patientRow = $pdo->query("SELECT `data` FROM `patient_profile` WHERE `id` = 'main' LIMIT 1")->fetch();
$patient = $patientRow ? json_decode($patientRow['data'], true) : $defaultPatient;

jsonResponse([
    'ok' => true,
    'caregivers' => fetchCollection($pdo, 'caregivers'),
    'liquids' => fetchCollection($pdo, 'liquids'),
    'medications' => fetchCollection($pdo, 'medications'),
    'medSchedules' => fetchCollection($pdo, 'med_schedules'),
    'exams' => fetchCollection($pdo, 'exams'),
    'shifts' => fetchCollection($pdo, 'shifts'),
    'invoices' => fetchCollection($pdo, 'invoices'),
    'patient' => is_array($patient) ? $patient : $defaultPatient,
]);
