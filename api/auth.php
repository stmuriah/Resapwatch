<?php
require_once __DIR__ . '/config.php';

try {
    $pdo = getDbConnection();
    $method = $_SERVER['REQUEST_METHOD'];

    if ($method === 'GET') {
        $stmt = $pdo->query('SELECT * FROM users ORDER BY created_at ASC');
        $rows = $stmt->fetchAll();
        $users = array_map('mapUserRow', $rows);
        sendJson(['success' => true, 'users' => $users]);
    }

    if ($method === 'POST') {
        $body = readJsonBody();
        $action = $body['action'] ?? '';

        if ($action === 'login') {
            $email = strtolower(trim((string)($body['email'] ?? '')));
            $password = trim((string)($body['password'] ?? ''));

            if ($email === '' || $password === '') {
                sendJson([
                    'success' => false,
                    'error' => 'Please enter both email address and password.'
                ], 400);
            }

            $stmt = $pdo->prepare('SELECT * FROM users WHERE LOWER(email) = ? LIMIT 1');
            $stmt->execute([$email]);
            $row = $stmt->fetch();

            $passwordMatches = false;
            if ($row) {
                $stored = (string)$row['password'];
                $passwordMatches = password_verify($password, $stored) || hash_equals($stored, $password);
            }

            if ($row && $passwordMatches) {
                sendJson([
                    'success' => true,
                    'user' => mapUserRow($row)
                ]);
            }

            sendJson([
                'success' => false,
                'error' => 'Invalid email address or password. Please check your credentials and try again.'
            ], 401);
        }

        if ($action === 'register') {
            $email = strtolower(trim((string)($body['email'] ?? '')));
            $name = trim((string)($body['name'] ?? ''));
            $password = (string)($body['password'] ?? '');
            $confirmPassword = $body['confirmPassword'] ?? null;

            if ($name === '' || $email === '' || trim($password) === '') {
                sendJson(['success' => false, 'error' => 'Full name, email, and password are required.'], 400);
            }

            if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
                sendJson(['success' => false, 'error' => 'Please enter a valid email address.'], 400);
            }

            if (strlen($password) < 6) {
                sendJson(['success' => false, 'error' => 'Password must be at least 6 characters long.'], 400);
            }

            if ($confirmPassword !== null && $password !== (string)$confirmPassword) {
                sendJson(['success' => false, 'error' => 'Password and Confirm Password do not match.'], 400);
            }

            $check = $pdo->prepare('SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1');
            $check->execute([$email]);
            if ($check->fetch()) {
                sendJson(['success' => false, 'error' => 'Email address is already registered. Please sign in instead.'], 409);
            }

            // Strictly enforce Citizen ('community') role on public registration regardless of client input
            $enforcedRole = 'community';
            $id = 'USR-COM-' . substr((string)round(microtime(true) * 1000), -4) . random_int(10, 99);

            $stmt = $pdo->prepare(
                'INSERT INTO users (id, email, password, name, role, title, phone, district, subdistrict, avatar)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
            );
            $stmt->execute([
                $id,
                $email,
                password_hash($password, PASSWORD_DEFAULT),
                $name,
                $enforcedRole,
                'Community Member (Citizen)',
                $body['phone'] ?? '+62 812-0000-0000',
                $body['district'] ?? 'Jakarta Barat',
                $body['subdistrict'] ?? null,
                'https://api.dicebear.com/7.x/bottts/svg?seed=' . urlencode($email),
            ]);

            $fetch = $pdo->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
            $fetch->execute([$id]);
            $newRow = $fetch->fetch();
            sendJson(['success' => true, 'user' => mapUserRow($newRow)], 201);
        }

        if ($action === 'add_user') {
            $email = strtolower(trim((string)($body['email'] ?? '')));
            $name = trim((string)($body['name'] ?? ''));
            $password = trim((string)($body['password'] ?? ''));
            $role = trim((string)($body['role'] ?? 'community'));

            if (!in_array($role, ['admin', 'inspector', 'technician', 'community'], true)) {
                $role = 'community';
            }

            if ($name === '' || $email === '' || $password === '') {
                sendJson(['success' => false, 'error' => 'Name, email, and password are required.'], 400);
            }

            $check = $pdo->prepare('SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1');
            $check->execute([$email]);
            if ($check->fetch()) {
                sendJson(['success' => false, 'error' => 'Email address is already registered. Please log in instead.'], 409);
            }

            $id = trim((string)($body['id'] ?? ''));
            if ($id === '') {
                $prefix = strtoupper(substr($role, 0, 3));
                $id = 'USR-' . $prefix . '-' . substr((string)round(microtime(true) * 1000), -4);
            }

            $stmt = $pdo->prepare(
                'INSERT INTO users (id, email, password, name, role, title, department, team_name, phone, district, subdistrict, rt_rw, badge_id, assigned_districts, avatar)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
            );
            $stmt->execute([
                $id,
                $email,
                password_hash($password, PASSWORD_DEFAULT),
                $name,
                $role,
                $body['title'] ?? ($role === 'community' ? 'Community Member (Citizen)' : 'Staff'),
                $body['department'] ?? null,
                $body['teamName'] ?? null,
                $body['phone'] ?? '+62 812-0000-0000',
                $body['district'] ?? 'Jakarta Barat',
                $body['subdistrict'] ?? null,
                $body['rtRw'] ?? null,
                $body['badgeId'] ?? null,
                isset($body['assignedDistricts']) ? encodeJsonField($body['assignedDistricts']) : null,
                $body['avatar'] ?? ('https://api.dicebear.com/7.x/bottts/svg?seed=' . urlencode($email)),
            ]);

            $fetch = $pdo->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
            $fetch->execute([$id]);
            $newRow = $fetch->fetch();
            sendJson(['success' => true, 'user' => mapUserRow($newRow)], 201);
        }

        if ($action === 'update_user') {
            $id = trim((string)($body['id'] ?? ''));
            if ($id === '') {
                sendJson(['success' => false, 'error' => 'User ID is required.'], 400);
            }

            $stmt = $pdo->prepare(
                'UPDATE users
                 SET name = COALESCE(?, name),
                     email = COALESCE(?, email),
                     role = COALESCE(?, role),
                     title = COALESCE(?, title),
                     department = COALESCE(?, department),
                     team_name = COALESCE(?, team_name),
                     phone = COALESCE(?, phone),
                     district = COALESCE(?, district),
                     subdistrict = COALESCE(?, subdistrict),
                     rt_rw = COALESCE(?, rt_rw),
                     badge_id = COALESCE(?, badge_id),
                     assigned_districts = COALESCE(?, assigned_districts),
                     avatar = COALESCE(?, avatar)
                 WHERE id = ?'
            );
            $stmt->execute([
                $body['name'] ?? null,
                isset($body['email']) ? strtolower(trim((string)$body['email'])) : null,
                $body['role'] ?? null,
                $body['title'] ?? null,
                $body['department'] ?? null,
                $body['teamName'] ?? null,
                $body['phone'] ?? null,
                $body['district'] ?? null,
                $body['subdistrict'] ?? null,
                $body['rtRw'] ?? null,
                $body['badgeId'] ?? null,
                isset($body['assignedDistricts']) ? encodeJsonField($body['assignedDistricts']) : null,
                $body['avatar'] ?? null,
                $id,
            ]);

            $fetch = $pdo->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
            $fetch->execute([$id]);
            $updated = $fetch->fetch();
            if (!$updated) {
                sendJson(['success' => false, 'error' => 'User not found.'], 404);
            }
            sendJson(['success' => true, 'user' => mapUserRow($updated)]);
        }

        sendJson(['success' => false, 'error' => 'Unsupported action.'], 400);
    }

    sendJson(['success' => false, 'error' => 'Method not allowed.'], 405);
} catch (Throwable $e) {
    sendJson(['success' => false, 'error' => $e->getMessage()], 500);
}
