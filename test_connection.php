
<?php

require_once "database.php";

echo "Avepo database connection successful!";

// Check users table
$users = $conn->query("SELECT COUNT(*) AS total FROM users");

// Check products table
$products = $conn->query("SELECT COUNT(*) AS total FROM products");

if ($users && $products) {

    $userCount = $users->fetch_assoc()["total"];
    $productCount = $products->fetch_assoc()["total"];

    echo "<br>Users registered: " . $userCount;

    echo "<br>Products in database: " . $productCount;

} else {

    echo "<br>Could not read the existing tables.";

}

$conn->close();

?>