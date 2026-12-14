<?php
session_start();

require_once "database.php";

header("Content-Type: application/json");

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

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    echo json_encode([
        "success" => false,
        "message" => "Invalid request."
    ]);
    exit;
}

$farmer_id = $_SESSION["user_id"];
$product_id = $_POST["product_id"] ?? "";

if (!ctype_digit((string)$product_id) || (int)$product_id < 1) {
    echo json_encode([
        "success" => false,
        "message" => "Invalid product ID."
    ]);
    exit;
}

$stmt = $conn->prepare(
    "SELECT image FROM products WHERE id = ? AND farmer_id = ?"
);

$stmt->bind_param("ii", $product_id, $farmer_id);
$stmt->execute();

$result = $stmt->get_result();
$product = $result->fetch_assoc();
$stmt->close();

if (!$product) {
    echo json_encode([
        "success" => false,
        "message" => "Product not found or you do not own it."
    ]);
    exit;
}

$delete = $conn->prepare(
    "DELETE FROM products WHERE id = ? AND farmer_id = ?"
);

$delete->bind_param("ii", $product_id, $farmer_id);

if ($delete->execute() && $delete->affected_rows > 0) {

    $image = $product["image"];

    if (
        !empty($image) &&
        strpos($image, "uploads/") === 0 &&
        is_file($image)
    ) {
        unlink($image);
    }

    echo json_encode([
        "success" => true,
        "message" => "Product deleted successfully."
    ]);

} else {

    echo json_encode([
        "success" => false,
        "message" => "Could not delete product."
    ]);

}

$delete->close();
$conn->close();
?>

