
<?php
session_start();

require_once "database.php";

header("Content-Type: application/json");

// Check whether a farmer is logged in
if (
    !isset($_SESSION["user_id"]) ||
    !isset($_SESSION["user_role"]) ||
    $_SESSION["user_role"] !== "farmer"
) {
    echo json_encode([
        "success" => false,
        "message" => "Please log in as a farmer."
    ]);
    exit;
}

// Get the logged-in farmer's ID
$farmer_id = $_SESSION["user_id"];

// Retrieve only this farmer's products
$sql = "SELECT
            id,
            farmer_id,
            name,
            price,
            quantity,
            location,
            phone,
            description,
            image,
            created_at
        FROM products
        WHERE farmer_id = ?
        ORDER BY created_at DESC";

$stmt = $conn->prepare($sql);
$stmt->bind_param("i", $farmer_id);
$stmt->execute();

$result = $stmt->get_result();

$products = [];

while ($row = $result->fetch_assoc()) {
    $products[] = $row;
}

echo json_encode([
    "success" => true,
    "products" => $products
]);

$stmt->close();
$conn->close();
?>
