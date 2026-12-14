<?php
require_once "database.php";

header("Content-Type: application/json");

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
        ORDER BY products.created_at DESC";

$result = $conn->query($sql);

if ($result) {

    $products = [];

    while ($row = $result->fetch_assoc()) {
        $products[] = $row;
    }

    echo json_encode([
        "success" => true,
        "products" => $products
    ]);

} else {

    echo json_encode([
        "success" => false,
        "message" => "Could not retrieve products."
    ]);

}

$conn->close();
?>
