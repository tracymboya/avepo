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
$name = trim($_POST["name"] ?? "");
$price = trim($_POST["price"] ?? "");
$quantity = trim($_POST["quantity"] ?? "");
$location = trim($_POST["location"] ?? "");
$phone = trim($_POST["phone"] ?? "");
$description = trim($_POST["description"] ?? "");

if (
    $name === "" ||
    $price === "" ||
    $quantity === "" ||
    $location === "" ||
    $phone === "" ||
    $description === ""
) {
    echo json_encode([
        "success" => false,
        "message" => "Please fill in all product fields."
    ]);
    exit;
}

if (!is_numeric($price) || (float)$price <= 0) {
    echo json_encode([
        "success" => false,
        "message" => "Enter a valid product price."
    ]);
    exit;
}

if (!isset($_FILES["image"]) || $_FILES["image"]["error"] !== UPLOAD_ERR_OK) {
    echo json_encode([
        "success" => false,
        "message" => "Please select a product image."
    ]);
    exit;
}

$image = $_FILES["image"];

//Max image size to 5 MB
if ($image["size"] > 5 * 1024 * 1024) {
    echo json_encode([
        "success" => false,
        "message" => "Image must not exceed 5 MB."
    ]);
    exit;
}

$image_info = getimagesize($image["tmp_name"]);

if ($image_info === false) {
    echo json_encode([
        "success" => false,
        "message" => "The uploaded file must be an image."
    ]);
    exit;
}

$allowed_types = [
    IMAGETYPE_JPEG => "jpg",
    IMAGETYPE_PNG => "png",
    IMAGETYPE_WEBP => "webp"
];

$image_type = $image_info[2];

if (!isset($allowed_types[$image_type])) {
    echo json_encode([
        "success" => false,
        "message" => "Only JPG, PNG and WEBP images are allowed."
    ]);
    exit;
}

$upload_folder = __DIR__ . "/uploads/";

if (!is_dir($upload_folder)) {
    if (!mkdir($upload_folder, 0755, true)) {
        echo json_encode([
            "success" => false,
            "message" => "Could not create the uploads folder."
        ]);
        exit;
    }
}

$extension = $allowed_types[$image_type];
$file_name = bin2hex(random_bytes(16)) . "." . $extension;

$destination = $upload_folder . $file_name;
$database_image_path = "uploads/" . $file_name;

if (!move_uploaded_file($image["tmp_name"], $destination)) {
    echo json_encode([
        "success" => false,
        "message" => "Image upload failed."
    ]);
    exit;
}

$sql = "INSERT INTO products
        (farmer_id, name, price, quantity, location, phone, description, image)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)";

$stmt = $conn->prepare($sql);

if (!$stmt) {
    unlink($destination);

    echo json_encode([
        "success" => false,
        "message" => "Could not prepare product details."
    ]);
    exit;
}

$stmt->bind_param(
    "isdsssss",
    $farmer_id,
    $name,
    $price,
    $quantity,
    $location,
    $phone,
    $description,
    $database_image_path
);

if ($stmt->execute()) {

    echo json_encode([
        "success" => true,
        "message" => "Product uploaded successfully.",
        "product_id" => $stmt->insert_id
    ]);

} else {

    unlink($destination);

    echo json_encode([
        "success" => false,
        "message" => "Could not save the product."
    ]);

}

$stmt->close();
$conn->close();
?>
