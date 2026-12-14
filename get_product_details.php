<?php
require_once "database.php";

header("Content-Type: application/json");

$product_id = $_GET["id"] ?? "";

if (!ctype_digit((string)$product_id) || (int)$product_id < 1) {
    echo json_encode([
        "success" => false,
        "message" => "Invalid product ID."
    ]);
    exit;
}

$sql = "SELECT
            products.id,
            products.farmer_id,
            products.name,
            products.price,
            products.quantity,
            products.location,
            products.phone,
            products.description,
            products.image,
            products.created_at,
            users.name AS farmer_name
        FROM products
        INNER JOIN users
        ON products.farmer_id = users.id
        WHERE products.id = ?";

$stmt = $conn->prepare($sql);
$stmt->bind_param("i", $product_id);
$stmt->execute();

$result = $stmt->get_result();
$product = $result->fetch_assoc();

if ($product) {
    echo json_encode([
        "success" => true,
        "product" => $product
    ]);
} else {
    echo json_encode([
        "success" => false,
        "message" => "Product not found."
    ]);
}

$stmt->close();
$conn->close();
?>
