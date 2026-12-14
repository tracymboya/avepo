
<?php
// Start the current session
session_start();

// Clear all session variables
$_SESSION = [];

// Remove the session cookie from the browser
if (ini_get("session.use_cookies")) {

    $params = session_get_cookie_params();

    setcookie(
        session_name(),
        "",
        time() - 42000,
        $params["path"],
        $params["domain"],
        $params["secure"],
        $params["httponly"]
    );
}

// Destroy the session
session_destroy();

// Return a JSON response
header("Content-Type: application/json");

echo json_encode([
    "success" => true,
    "message" => "Logged out successfully."
]);
?>
