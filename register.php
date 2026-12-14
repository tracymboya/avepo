
<?php

require_once "database.php";

header("Content-Type: application/json");

// Only accept POST requests
if ($_SERVER["REQUEST_METHOD"] !== "POST") {

    echo json_encode([
        "success" => false,
        "message" => "Invalid request."
    ]);

    exit;
}

// Get registration details
$name = trim($_POST["name"] ?? "");
$email = trim($_POST["email"] ?? "");
$phone = trim($_POST["phone"] ?? "");
$password = $_POST["password"] ?? "";
$role = $_POST["role"] ?? "";

// Validate required fields
if (
    $name === "" ||
    $email === "" ||
    $password === "" ||
    !in_array($role, ["farmer", "buyer"], true)
) {

    echo json_encode([
        "success" => false,
        "message" => "Please fill in all required fields."
    ]);

    exit;
}

// Validate email
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {

    echo json_encode([
        "success" => false,
        "message" => "Enter a valid email address."
    ]);

    exit;
}

// Validate password
if (strlen($password) < 6) {

    echo json_encode([
        "success" => false,
        "message" => "Password must contain at least 6 characters."
    ]);

    exit;
}

// Check whether email already exists
$stmt = $conn->prepare(
    "SELECT id FROM users WHERE email = ?"
);

$stmt->bind_param("s", $email);
$stmt->execute();

$result = $stmt->get_result();

if ($result->num_rows > 0) {

    echo json_encode([
        "success" => false,
        "message" => "This email is already registered."
    ]);

    $stmt->close();
    $conn->close();

    exit;
}

$stmt->close();

// Hash password
$hashedPassword = password_hash(
    $password,
    PASSWORD_DEFAULT
);

// Insert new user
$stmt = $conn->prepare(
    "INSERT INTO users (name, email, phone, password, role)
     VALUES (?, ?, ?, ?, ?)"
);

$stmt->bind_param(
    "sssss",
    $name,
    $email,
    $phone,
    $hashedPassword,
    $role
);

if ($stmt->execute()) {

    echo json_encode([
        "success" => true,
        "message" => "Registration successful! You can now log in."
    ]);

} else {

    echo json_encode([
        "success" => false,
        "message" => "Registration failed. Please try again."
    ]);

}

$stmt->close();
$conn->close();

?>
