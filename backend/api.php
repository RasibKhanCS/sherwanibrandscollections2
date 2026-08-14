<?php
declare(strict_types=1);
require __DIR__ . '/config.php';

session_name('sbc_admin');
session_start(['cookie_httponly' => true, 'cookie_samesite' => 'Strict', 'cookie_secure' => false]);
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');

$pdo = db();
ensureExtendedSchema($pdo);

$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$input = json_decode(file_get_contents('php://input'), true) ?: [];

const WEBSITE_PAYMENT_METHODS = ['Cash on Delivery', 'Card'];
const SHOP_PAYMENT_METHODS = ['Cash', 'Card', 'Credit'];
const ORDER_STATUSES = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled', 'Returned'];

function respond(mixed $data, int $status = 200): never
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function fail(string $message, int $status = 400): never
{
    respond(['error' => $message], $status);
}

function adminOnly(): void
{
    if (empty($_SESSION['admin_id'])) fail('Admin login required', 401);
}

function csrf(): void
{
    $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (!$token || !hash_equals($_SESSION['csrf'] ?? '', $token)) fail('Invalid security token', 403);
}

function value(array $source, string $key, int $max = 500): string
{
    return mb_substr(trim((string)($source[$key] ?? '')), 0, $max);
}

function today(): string
{
    return date('Y-m-d');
}

function now(): string
{
    return date('Y-m-d H:i:s');
}

function moneyValue(mixed $value): float
{
    return round((float)$value, 2);
}

function generateNumber(string $prefix): string
{
    return $prefix . '-' . date('Ymd') . '-' . strtoupper(bin2hex(random_bytes(3)));
}

function validatePhone(string $phone): bool
{
    return (bool)preg_match('/^[0-9+() -]{7,30}$/', $phone);
}

function normalizePhone(string $phone): string
{
    return preg_replace('/\D+/', '', $phone) ?? '';
}

function periodWhere(string $period, string $column): string
{
    return match ($period) {
        'day' => "DATE($column)=CURDATE()",
        'year' => "YEAR($column)=YEAR(CURDATE())",
        default => "YEAR($column)=YEAR(CURDATE()) AND MONTH($column)=MONTH(CURDATE())",
    };
}

function ensureExtendedSchema(PDO $pdo): void
{
    static $ready = false;
    if ($ready) return;
    $ready = true;

    $pdo->exec("ALTER TABLE orders MODIFY payment_method ENUM('Cash on Delivery','Card') NOT NULL DEFAULT 'Cash on Delivery'");
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS shop_sales (
          id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
          sale_number VARCHAR(40) NOT NULL UNIQUE,
          customer_id INT UNSIGNED NOT NULL,
          payment_method ENUM('Cash','Card','Credit') NOT NULL DEFAULT 'Cash',
          status ENUM('Completed','Credit','Cancelled') NOT NULL DEFAULT 'Completed',
          subtotal DECIMAL(12,2) NOT NULL,
          total DECIMAL(12,2) NOT NULL,
          amount_paid DECIMAL(12,2) NOT NULL DEFAULT 0,
          balance_due DECIMAL(12,2) NOT NULL DEFAULT 0,
          notes VARCHAR(500) DEFAULT '',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          CONSTRAINT fk_shop_sale_customer FOREIGN KEY (customer_id) REFERENCES customers(id),
          INDEX idx_shop_sale_date_status (created_at, status)
        ) ENGINE=InnoDB
    ");
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS shop_sale_items (
          id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
          sale_id INT UNSIGNED NOT NULL,
          product_id INT UNSIGNED NOT NULL,
          product_code VARCHAR(80) NOT NULL,
          product_name VARCHAR(180) NOT NULL,
          brand_name VARCHAR(120) NOT NULL,
          quantity INT NOT NULL,
          unit_price DECIMAL(12,2) NOT NULL,
          purchase_price DECIMAL(12,2) NOT NULL,
          line_total DECIMAL(12,2) NOT NULL,
          CONSTRAINT fk_shop_item_sale FOREIGN KEY (sale_id) REFERENCES shop_sales(id) ON DELETE CASCADE,
          CONSTRAINT fk_shop_item_product FOREIGN KEY (product_id) REFERENCES products(id)
        ) ENGINE=InnoDB
    ");
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS credit_accounts (
          id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
          customer_id INT UNSIGNED NOT NULL,
          total_credit DECIMAL(12,2) NOT NULL DEFAULT 0,
          total_paid DECIMAL(12,2) NOT NULL DEFAULT 0,
          remaining_balance DECIMAL(12,2) NOT NULL DEFAULT 0,
          status ENUM('Open','Cleared') NOT NULL DEFAULT 'Cleared',
          notes VARCHAR(500) DEFAULT '',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          CONSTRAINT fk_credit_customer FOREIGN KEY (customer_id) REFERENCES customers(id),
          UNIQUE KEY uq_credit_customer (customer_id)
        ) ENGINE=InnoDB
    ");
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS credit_transactions (
          id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
          account_id INT UNSIGNED NOT NULL,
          type ENUM('Sale','Payment') NOT NULL,
          amount DECIMAL(12,2) NOT NULL,
          payment_method VARCHAR(40) DEFAULT '',
          reference VARCHAR(40) DEFAULT '',
          note VARCHAR(500) DEFAULT '',
          transaction_date DATE NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT fk_credit_transaction_account FOREIGN KEY (account_id) REFERENCES credit_accounts(id) ON DELETE CASCADE,
          INDEX idx_credit_transaction_date (transaction_date)
        ) ENGINE=InnoDB
    ");
}

function getCustomer(PDO $pdo, int $id): array
{
    $query = $pdo->prepare('SELECT * FROM customers WHERE id=?');
    $query->execute([$id]);
    return $query->fetch() ?: [];
}

function findCustomer(PDO $pdo, int $id, string $phone): array
{
    if ($id > 0) {
        $customer = getCustomer($pdo, $id);
        if ($customer) return $customer;
    }
    if ($phone !== '') {
        $query = $pdo->prepare('SELECT * FROM customers WHERE phone=? ORDER BY id DESC LIMIT 1');
        $query->execute([$phone]);
        $customer = $query->fetch();
        if ($customer) return $customer;
    }
    return [];
}

function upsertCustomer(PDO $pdo, array $source): array
{
    $requestedId = (int)($source['customer_id'] ?? 0);
    $fullName = value($source, 'full_name', 160) ?: value($source, 'customer_name', 160);
    $phone = value($source, 'phone', 30);
    $existing = findCustomer($pdo, $requestedId, $phone);
    $customer = [
        'full_name' => $fullName,
        'phone' => $phone,
        'whatsapp' => value($source, 'whatsapp', 30),
        'email' => filter_var(value($source, 'email', 190), FILTER_VALIDATE_EMAIL) ?: '',
        'address' => value($source, 'address', 500),
        'city' => value($source, 'city', 100),
        'province' => value($source, 'province', 100) ?: 'Punjab',
        'postal_code' => value($source, 'postal_code', 20),
    ];

    if ($existing) {
        $merged = [
            'full_name' => $customer['full_name'] ?: $existing['full_name'],
            'phone' => $customer['phone'] ?: $existing['phone'],
            'whatsapp' => $customer['whatsapp'] ?: $existing['whatsapp'],
            'email' => $customer['email'] ?: $existing['email'],
            'address' => $customer['address'] ?: $existing['address'],
            'city' => $customer['city'] ?: $existing['city'],
            'province' => $customer['province'] ?: $existing['province'],
            'postal_code' => $customer['postal_code'] ?: $existing['postal_code'],
        ];
        $update = $pdo->prepare('UPDATE customers SET full_name=?,phone=?,whatsapp=?,email=?,address=?,city=?,province=?,postal_code=? WHERE id=?');
        $update->execute([$merged['full_name'], $merged['phone'], $merged['whatsapp'], $merged['email'], $merged['address'], $merged['city'], $merged['province'], $merged['postal_code'], (int)$existing['id']]);
        return getCustomer($pdo, (int)$existing['id']);
    }

    $insert = $pdo->prepare('INSERT INTO customers (full_name,phone,whatsapp,email,address,city,province,postal_code) VALUES (?,?,?,?,?,?,?,?)');
    $insert->execute([
        $customer['full_name'],
        $customer['phone'],
        $customer['whatsapp'],
        $customer['email'],
        $customer['address'],
        $customer['city'],
        $customer['province'],
        $customer['postal_code'],
    ]);
    return getCustomer($pdo, (int)$pdo->lastInsertId());
}

function getCreditAccountForCustomer(PDO $pdo, int $customerId): array
{
    $query = $pdo->prepare('SELECT * FROM credit_accounts WHERE customer_id=? FOR UPDATE');
    $query->execute([$customerId]);
    $account = $query->fetch();
    if ($account) return $account;

    $insert = $pdo->prepare("INSERT INTO credit_accounts (customer_id,total_credit,total_paid,remaining_balance,status,notes) VALUES (?,?,?,?,?,?)");
    $insert->execute([$customerId, 0, 0, 0, 'Cleared', '']);
    $query->execute([$customerId]);
    return $query->fetch() ?: [];
}

function getCreditAccountById(PDO $pdo, int $accountId): array
{
    $query = $pdo->prepare('SELECT * FROM credit_accounts WHERE id=? FOR UPDATE');
    $query->execute([$accountId]);
    return $query->fetch() ?: [];
}

function applyCreditTransaction(PDO $pdo, array $account, string $type, float $amount, string $paymentMethod, string $reference, string $note, string $date): void
{
    if ($amount <= 0) return;
    $insert = $pdo->prepare('INSERT INTO credit_transactions (account_id,type,amount,payment_method,reference,note,transaction_date) VALUES (?,?,?,?,?,?,?)');
    $insert->execute([(int)$account['id'], $type, moneyValue($amount), $paymentMethod, $reference, $note, $date]);

    $totalCredit = moneyValue($account['total_credit']);
    $totalPaid = moneyValue($account['total_paid']);
    $remaining = moneyValue($account['remaining_balance']);
    if ($type === 'Sale') {
        $totalCredit += $amount;
        $remaining += $amount;
    } else {
        $totalPaid += $amount;
        $remaining = max(0, $remaining - $amount);
    }
    $status = $remaining > 0 ? 'Open' : 'Cleared';
    $update = $pdo->prepare('UPDATE credit_accounts SET total_credit=?,total_paid=?,remaining_balance=?,status=? WHERE id=?');
    $update->execute([$totalCredit, $totalPaid, $remaining, $status, (int)$account['id']]);
}

try {
    if ($action === 'catalog' && $method === 'GET') {
        $products = $pdo->query("SELECT p.*,b.name brand_name,c.name category_name FROM products p JOIN brands b ON b.id=p.brand_id JOIN categories c ON c.id=p.category_id WHERE p.active=1 AND b.active=1 ORDER BY b.name,p.created_at DESC")->fetchAll();
        foreach ($products as &$product) {
            $product['colors'] = json_decode($product['colors_json'] ?: '[]', true);
            unset($product['colors_json'], $product['purchase_price']);
        }
        respond([
            'brands' => $pdo->query("SELECT * FROM brands WHERE active=1 ORDER BY gender,name")->fetchAll(),
            'categories' => $pdo->query("SELECT * FROM categories WHERE active=1 ORDER BY gender,name")->fetchAll(),
            'products' => $products,
        ]);
    }

    if ($action === 'save-customer-lead' && $method === 'POST') {
        $fullName = value($input, 'full_name', 160);
        $phone = value($input, 'phone', 30);
        $city = value($input, 'city', 100);
        if (!$fullName || !$phone || !$city) fail('Name, phone number and city are required');
        if (!validatePhone($phone)) fail('Invalid phone number');
        $customer = upsertCustomer($pdo, [
            'full_name' => $fullName,
            'phone' => $phone,
            'city' => $city,
            'province' => value($input, 'province', 100) ?: 'Punjab',
            'address' => value($input, 'address', 500),
            'whatsapp' => value($input, 'whatsapp', 30),
        ]);
        respond(['success' => true, 'customer' => $customer]);
    }

    if ($action === 'order' && $method === 'POST') {
        if (empty($input['terms_accepted'])) fail('Terms must be accepted');
        $name = value($input, 'full_name', 160);
        $phone = value($input, 'phone', 30);
        $address = value($input, 'address', 500);
        $city = value($input, 'city', 100);
        $province = value($input, 'province', 100);
        if (!$name || !$phone || !$address || !$city || !$province) fail('Name, phone and complete delivery address are required');
        if (!validatePhone($phone)) fail('Invalid phone number');
        $items = $input['items'] ?? [];
        if (!is_array($items) || !$items) fail('Cart is empty');

        $pdo->beginTransaction();
        $ids = array_map(fn($item) => (int)($item['product_id'] ?? 0), $items);
        $marks = implode(',', array_fill(0, count($ids), '?'));
        $query = $pdo->prepare("SELECT p.*,b.name brand_name FROM products p JOIN brands b ON b.id=p.brand_id WHERE p.id IN ($marks) AND p.active=1 FOR UPDATE");
        $query->execute($ids);
        $productMap = [];
        foreach ($query->fetchAll() as $product) $productMap[(int)$product['id']] = $product;

        $subtotal = 0.0;
        foreach ($items as $item) {
            $id = (int)($item['product_id'] ?? 0);
            $quantity = max(1, min(20, (int)($item['quantity'] ?? 1)));
            if (!isset($productMap[$id])) throw new RuntimeException('A product is unavailable');
            if ((int)$productMap[$id]['stock'] < $quantity) throw new RuntimeException($productMap[$id]['name'] . ' has insufficient stock');
            $subtotal += moneyValue($productMap[$id]['sale_price']) * $quantity;
        }

        $customer = upsertCustomer($pdo, $input);
        $orderNumber = generateNumber('SBC');
        $delivery = $subtotal >= 5000 ? 0 : 250;
        $paymentMethod = in_array(value($input, 'payment_method', 20), WEBSITE_PAYMENT_METHODS, true) ? value($input, 'payment_method', 20) : 'Cash on Delivery';
        $total = $subtotal + $delivery;
        $order = $pdo->prepare('INSERT INTO orders (order_number,customer_id,payment_method,subtotal,delivery_fee,total,terms_accepted,notes) VALUES (?,?,?,?,?,?,?,?)');
        $order->execute([$orderNumber, (int)$customer['id'], $paymentMethod, $subtotal, $delivery, $total, 1, value($input, 'notes', 500)]);
        $orderId = (int)$pdo->lastInsertId();

        $insert = $pdo->prepare('INSERT INTO order_items (order_id,product_id,product_name,brand_name,color,quantity,unit_price,purchase_price,line_total) VALUES (?,?,?,?,?,?,?,?,?)');
        $stock = $pdo->prepare('UPDATE products SET stock=stock-? WHERE id=?');
        foreach ($items as $item) {
            $id = (int)$item['product_id'];
            $quantity = max(1, min(20, (int)($item['quantity'] ?? 1)));
            $product = $productMap[$id];
            $insert->execute([$orderId, $id, $product['name'], $product['brand_name'], value($item, 'color', 80), $quantity, $product['sale_price'], $product['purchase_price'], moneyValue($product['sale_price']) * $quantity]);
            $stock->execute([$quantity, $id]);
        }
        $pdo->commit();
        respond(['success' => true, 'order_number' => $orderNumber, 'total' => $total, 'payment_method' => $paymentMethod], 201);
    }

    if ($action === 'login' && $method === 'POST') {
        $query = $pdo->prepare('SELECT * FROM admins WHERE username=?');
        $query->execute([value($input, 'username', 80)]);
        $admin = $query->fetch();
        if (!$admin || !password_verify((string)($input['password'] ?? ''), $admin['password_hash'])) fail('Invalid username or password', 401);
        session_regenerate_id(true);
        $_SESSION['admin_id'] = $admin['id'];
        $_SESSION['admin_name'] = $admin['name'];
        $_SESSION['csrf'] = bin2hex(random_bytes(24));
        respond(['authenticated' => true, 'name' => $admin['name'], 'csrf' => $_SESSION['csrf']]);
    }

    if ($action === 'session' && $method === 'GET') respond(['authenticated' => !empty($_SESSION['admin_id']), 'name' => $_SESSION['admin_name'] ?? '', 'csrf' => $_SESSION['csrf'] ?? '']);
    if ($action === 'logout' && $method === 'POST') {
        adminOnly();
        csrf();
        session_destroy();
        respond(['success' => true]);
    }

    if ($action === 'admin-dashboard' && $method === 'GET') {
        adminOnly();
        $period = $_GET['period'] ?? 'month';
        $websiteWhere = periodWhere($period, 'o.created_at');
        $shopWhere = periodWhere($period, 's.created_at');
        $expenseWhere = periodWhere($period, 'expense_date');

        $websiteOrders = $pdo->query("SELECT o.*,c.full_name,c.phone,c.whatsapp,c.email,c.address,c.city,c.province,c.postal_code FROM orders o JOIN customers c ON c.id=o.customer_id ORDER BY o.created_at DESC LIMIT 200")->fetchAll();
        $shopSales = $pdo->query("SELECT s.*,c.full_name customer_name,c.phone FROM shop_sales s JOIN customers c ON c.id=s.customer_id ORDER BY s.created_at DESC LIMIT 200")->fetchAll();
        $creditAccounts = $pdo->query("SELECT ca.*,c.full_name customer_name,c.phone FROM credit_accounts ca JOIN customers c ON c.id=ca.customer_id ORDER BY ca.remaining_balance DESC,ca.updated_at DESC")->fetchAll();
        $creditTransactions = $pdo->query("SELECT ct.*,ca.customer_id,c.full_name customer_name,c.phone FROM credit_transactions ct JOIN credit_accounts ca ON ca.id=ct.account_id JOIN customers c ON c.id=ca.customer_id ORDER BY ct.transaction_date DESC,ct.id DESC LIMIT 300")->fetchAll();

        $websiteSales = $pdo->query("SELECT o.id,o.total FROM orders o WHERE $websiteWhere AND o.status='Delivered'")->fetchAll();
        $shopPeriodSales = $pdo->query("SELECT s.id,s.total FROM shop_sales s WHERE $shopWhere AND s.status<>'Cancelled'")->fetchAll();
        $websiteItems = $pdo->query("SELECT oi.* FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE $websiteWhere AND o.status='Delivered'")->fetchAll();
        $shopItems = $pdo->query("SELECT si.* FROM shop_sale_items si JOIN shop_sales s ON s.id=si.sale_id WHERE $shopWhere AND s.status<>'Cancelled'")->fetchAll();

        $websiteRevenue = array_reduce($websiteSales, fn($sum, $row) => $sum + moneyValue($row['total']), 0.0);
        $shopRevenue = array_reduce($shopPeriodSales, fn($sum, $row) => $sum + moneyValue($row['total']), 0.0);
        $websiteCost = array_reduce($websiteItems, fn($sum, $row) => $sum + moneyValue($row['purchase_price']) * (int)$row['quantity'], 0.0);
        $shopCost = array_reduce($shopItems, fn($sum, $row) => $sum + moneyValue($row['purchase_price']) * (int)$row['quantity'], 0.0);
        $expenses = (float)$pdo->query("SELECT COALESCE(SUM(amount),0) FROM expenses WHERE $expenseWhere")->fetchColumn();
        $creditDue = array_reduce($creditAccounts, fn($sum, $row) => $sum + moneyValue($row['remaining_balance']), 0.0);

        $daily = [];
        foreach ($pdo->query("SELECT DATE(created_at) day,SUM(total) total FROM orders WHERE created_at>=DATE_SUB(CURDATE(),INTERVAL 30 DAY) AND status='Delivered' GROUP BY DATE(created_at)") as $row) {
            $day = $row['day'];
            $daily[$day] = ['day' => $day, 'website_sales' => moneyValue($row['total']), 'shop_sales' => 0, 'total_sales' => moneyValue($row['total'])];
        }
        foreach ($pdo->query("SELECT DATE(created_at) day,SUM(total) total FROM shop_sales WHERE created_at>=DATE_SUB(CURDATE(),INTERVAL 30 DAY) AND status<>'Cancelled' GROUP BY DATE(created_at)") as $row) {
            $day = $row['day'];
            if (!isset($daily[$day])) $daily[$day] = ['day' => $day, 'website_sales' => 0, 'shop_sales' => 0, 'total_sales' => 0];
            $daily[$day]['shop_sales'] += moneyValue($row['total']);
            $daily[$day]['total_sales'] += moneyValue($row['total']);
        }
        ksort($daily);

        $sold = [];
        $soldRows = $pdo->query("SELECT oi.product_id,oi.product_name,oi.brand_name,SUM(oi.quantity) quantity,SUM(oi.line_total) revenue,SUM(oi.purchase_price*oi.quantity) purchase_cost FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE $websiteWhere AND o.status='Delivered' GROUP BY oi.product_id,oi.product_name,oi.brand_name")->fetchAll();
        foreach ($soldRows as $row) {
            $key = $row['product_id'] . ':' . $row['product_name'];
            $sold[$key] = [
                'product_id' => (int)$row['product_id'],
                'product_name' => $row['product_name'],
                'brand_name' => $row['brand_name'],
                'quantity' => (int)$row['quantity'],
                'revenue' => moneyValue($row['revenue']),
                'purchase_cost' => moneyValue($row['purchase_cost']),
                'gross_profit' => moneyValue($row['revenue']) - moneyValue($row['purchase_cost']),
            ];
        }
        $shopSoldRows = $pdo->query("SELECT si.product_id,si.product_name,si.brand_name,SUM(si.quantity) quantity,SUM(si.line_total) revenue,SUM(si.purchase_price*si.quantity) purchase_cost FROM shop_sale_items si JOIN shop_sales s ON s.id=si.sale_id WHERE $shopWhere AND s.status<>'Cancelled' GROUP BY si.product_id,si.product_name,si.brand_name")->fetchAll();
        foreach ($shopSoldRows as $row) {
            $key = $row['product_id'] . ':' . $row['product_name'];
            if (!isset($sold[$key])) {
                $sold[$key] = [
                    'product_id' => (int)$row['product_id'],
                    'product_name' => $row['product_name'],
                    'brand_name' => $row['brand_name'],
                    'quantity' => 0,
                    'revenue' => 0,
                    'purchase_cost' => 0,
                    'gross_profit' => 0,
                ];
            }
            $sold[$key]['quantity'] += (int)$row['quantity'];
            $sold[$key]['revenue'] += moneyValue($row['revenue']);
            $sold[$key]['purchase_cost'] += moneyValue($row['purchase_cost']);
            $sold[$key]['gross_profit'] = $sold[$key]['revenue'] - $sold[$key]['purchase_cost'];
        }

        $websiteCustomerStats = [];
        foreach ($pdo->query("SELECT customer_id,COUNT(*) website_orders,COALESCE(SUM(CASE WHEN status='Delivered' THEN total ELSE 0 END),0) website_spent FROM orders GROUP BY customer_id") as $row) {
            $websiteCustomerStats[(int)$row['customer_id']] = $row;
        }
        $shopCustomerStats = [];
        foreach ($pdo->query("SELECT customer_id,COUNT(*) shop_sales,COALESCE(SUM(CASE WHEN status<>'Cancelled' THEN total ELSE 0 END),0) shop_spent FROM shop_sales GROUP BY customer_id") as $row) {
            $shopCustomerStats[(int)$row['customer_id']] = $row;
        }
        $creditMap = [];
        foreach ($creditAccounts as $account) $creditMap[(int)$account['customer_id']] = moneyValue($account['remaining_balance']);

        $customers = [];
        foreach ($pdo->query('SELECT * FROM customers ORDER BY created_at DESC LIMIT 200') as $customer) {
            $id = (int)$customer['id'];
            $customers[] = $customer + [
                'website_orders' => (int)($websiteCustomerStats[$id]['website_orders'] ?? 0),
                'website_spent' => moneyValue($websiteCustomerStats[$id]['website_spent'] ?? 0),
                'shop_sales' => (int)($shopCustomerStats[$id]['shop_sales'] ?? 0),
                'shop_spent' => moneyValue($shopCustomerStats[$id]['shop_spent'] ?? 0),
                'credit_due' => $creditMap[$id] ?? 0,
            ];
        }

        respond([
            'summary' => [
                'total_sales' => $websiteRevenue + $shopRevenue,
                'website_sales' => $websiteRevenue,
                'shop_sales' => $shopRevenue,
                'product_cost' => $websiteCost + $shopCost,
                'website_cost' => $websiteCost,
                'shop_cost' => $shopCost,
                'website_orders' => count($websiteSales),
                'shop_orders' => count($shopPeriodSales),
                'expenses' => $expenses,
                'credit_due' => $creditDue,
                'profit' => $websiteRevenue + $shopRevenue - $websiteCost - $shopCost - $expenses,
            ],
            'daily' => array_values($daily),
            'sold_items' => array_values($sold),
            'customers' => $customers,
            'orders' => $websiteOrders,
            'website_orders' => $websiteOrders,
            'shop_sales' => $shopSales,
            'credit_accounts' => $creditAccounts,
            'credit_transactions' => $creditTransactions,
            'expenses' => $pdo->query('SELECT * FROM expenses ORDER BY expense_date DESC,id DESC LIMIT 200')->fetchAll(),
            'products' => $pdo->query("SELECT p.*,b.name brand_name,c.name category_name FROM products p JOIN brands b ON b.id=p.brand_id JOIN categories c ON c.id=p.category_id ORDER BY p.updated_at DESC")->fetchAll(),
            'brands' => $pdo->query('SELECT * FROM brands ORDER BY gender,name')->fetchAll(),
            'categories' => $pdo->query('SELECT * FROM categories ORDER BY gender,name')->fetchAll(),
        ]);
    }

    if ($action === 'save-product' && $method === 'POST') {
        adminOnly();
        csrf();
        $id = (int)($input['id'] ?? 0);
        $fields = ['brand_id', 'category_id', 'name', 'sku', 'gender', 'season', 'description', 'sale_price', 'original_price', 'purchase_price', 'stock', 'is_sale', 'is_new', 'image_url', 'active'];
        $values = array_map(fn($field) => $input[$field] ?? '', $fields);
        if ($id) {
            $set = implode(',', array_map(fn($field) => "$field=?", $fields));
            $query = $pdo->prepare("UPDATE products SET $set WHERE id=?");
            $values[] = $id;
            $query->execute($values);
        } else {
            $marks = implode(',', array_fill(0, count($fields), '?'));
            $query = $pdo->prepare('INSERT INTO products (' . implode(',', $fields) . ") VALUES ($marks)");
            $query->execute($values);
        }
        respond(['success' => true]);
    }

    if ($action === 'delete-product' && $method === 'POST') {
        adminOnly();
        csrf();
        $query = $pdo->prepare('UPDATE products SET active=0 WHERE id=?');
        $query->execute([(int)($input['id'] ?? 0)]);
        respond(['success' => true]);
    }

    if ($action === 'save-brand' && $method === 'POST') {
        adminOnly();
        csrf();
        $id = (int)($input['id'] ?? 0);
        if ($id) {
            $query = $pdo->prepare('UPDATE brands SET name=?,gender=?,description=?,image_url=?,active=? WHERE id=?');
            $query->execute([value($input, 'name', 120), value($input, 'gender', 10), value($input, 'description', 500), value($input, 'image_url', 500), (int)($input['active'] ?? 1), $id]);
        } else {
            $query = $pdo->prepare('INSERT INTO brands (name,gender,description,image_url) VALUES (?,?,?,?)');
            $query->execute([value($input, 'name', 120), value($input, 'gender', 10), value($input, 'description', 500), value($input, 'image_url', 500)]);
        }
        respond(['success' => true]);
    }

    if ($action === 'save-category' && $method === 'POST') {
        adminOnly();
        csrf();
        $id = (int)($input['id'] ?? 0);
        if ($id) {
            $query = $pdo->prepare('UPDATE categories SET name=?,gender=?,description=?,active=? WHERE id=?');
            $query->execute([value($input, 'name', 120), value($input, 'gender', 10), value($input, 'description', 500), (int)($input['active'] ?? 1), $id]);
        } else {
            $query = $pdo->prepare('INSERT INTO categories (name,gender,description) VALUES (?,?,?)');
            $query->execute([value($input, 'name', 120), value($input, 'gender', 10), value($input, 'description', 500)]);
        }
        respond(['success' => true]);
    }

    if ($action === 'delete-brand' && $method === 'POST') {
        adminOnly();
        csrf();
        $query = $pdo->prepare('UPDATE brands SET active=0 WHERE id=?');
        $query->execute([(int)($input['id'] ?? 0)]);
        respond(['success' => true]);
    }

    if ($action === 'delete-category' && $method === 'POST') {
        adminOnly();
        csrf();
        $query = $pdo->prepare('UPDATE categories SET active=0 WHERE id=?');
        $query->execute([(int)($input['id'] ?? 0)]);
        respond(['success' => true]);
    }

    if ($action === 'save-expense' && $method === 'POST') {
        adminOnly();
        csrf();
        $query = $pdo->prepare('INSERT INTO expenses (expense_date,category,amount,note) VALUES (?,?,?,?)');
        $query->execute([value($input, 'expense_date', 10), value($input, 'category', 120), (float)($input['amount'] ?? 0), value($input, 'note', 500)]);
        respond(['success' => true]);
    }

    if ($action === 'order-status' && $method === 'POST') {
        adminOnly();
        csrf();
        $status = value($input, 'status', 20);
        if (!in_array($status, ORDER_STATUSES, true)) fail('Invalid status');
        $query = $pdo->prepare('UPDATE orders SET status=? WHERE id=?');
        $query->execute([$status, (int)($input['id'] ?? 0)]);
        respond(['success' => true]);
    }

    if ($action === 'save-shop-sale' && $method === 'POST') {
        adminOnly();
        csrf();
        $customerName = value($input, 'customer_name', 160);
        $phone = value($input, 'phone', 30);
        $paymentMethod = value($input, 'payment_method', 20);
        $quantity = max(1, min(20, (int)($input['quantity'] ?? 1)));
        if (!$customerName || !$phone) fail('Customer name and phone number are required');
        if (!validatePhone($phone)) fail('Invalid phone number');
        if (!in_array($paymentMethod, SHOP_PAYMENT_METHODS, true)) fail('Invalid payment method');

        $pdo->beginTransaction();
        $query = $pdo->prepare("SELECT p.*,b.name brand_name FROM products p JOIN brands b ON b.id=p.brand_id WHERE p.active=1 AND (p.id=? OR p.sku=?) LIMIT 1 FOR UPDATE");
        $query->execute([(int)($input['product_id'] ?? 0), value($input, 'product_code', 80)]);
        $product = $query->fetch();
        if (!$product) throw new RuntimeException('Valid product code is required');
        if ((int)$product['stock'] < $quantity) throw new RuntimeException($product['name'] . ' has insufficient stock');

        $salePrice = max(0, moneyValue($input['sale_price'] ?? $product['sale_price']));
        $total = $salePrice * $quantity;
        $amountPaid = $paymentMethod === 'Credit' ? min($total, max(0, moneyValue($input['amount_paid'] ?? 0))) : $total;
        $balanceDue = max(0, $total - $amountPaid);
        $customer = upsertCustomer($pdo, [
            'full_name' => $customerName,
            'phone' => $phone,
            'city' => value($input, 'city', 100) ?: 'Mianwali',
            'province' => 'Punjab',
        ]);

        $saleNumber = generateNumber('SHOP');
        $insertSale = $pdo->prepare('INSERT INTO shop_sales (sale_number,customer_id,payment_method,status,subtotal,total,amount_paid,balance_due,notes) VALUES (?,?,?,?,?,?,?,?,?)');
        $insertSale->execute([$saleNumber, (int)$customer['id'], $paymentMethod, $balanceDue > 0 ? 'Credit' : 'Completed', $total, $total, $amountPaid, $balanceDue, value($input, 'note', 500)]);
        $saleId = (int)$pdo->lastInsertId();

        $insertItem = $pdo->prepare('INSERT INTO shop_sale_items (sale_id,product_id,product_code,product_name,brand_name,quantity,unit_price,purchase_price,line_total) VALUES (?,?,?,?,?,?,?,?,?)');
        $insertItem->execute([$saleId, (int)$product['id'], $product['sku'], $product['name'], $product['brand_name'], $quantity, $salePrice, moneyValue($product['purchase_price']), $total]);
        $stock = $pdo->prepare('UPDATE products SET stock=stock-? WHERE id=?');
        $stock->execute([$quantity, (int)$product['id']]);

        if ($balanceDue > 0) {
            $account = getCreditAccountForCustomer($pdo, (int)$customer['id']);
            applyCreditTransaction($pdo, $account, 'Sale', $balanceDue, $paymentMethod, $saleNumber, $product['name'] . ' (' . $product['sku'] . ')', today());
        }

        $pdo->commit();
        respond(['success' => true]);
    }

    if ($action === 'save-credit-payment' && $method === 'POST') {
        adminOnly();
        csrf();
        $accountId = (int)($input['account_id'] ?? 0);
        $amount = max(0, moneyValue($input['amount'] ?? 0));
        if ($accountId <= 0) fail('Credit account not found');
        if ($amount <= 0) fail('Payment amount is required');

        $pdo->beginTransaction();
        $account = getCreditAccountById($pdo, $accountId);
        if (!$account) throw new RuntimeException('Credit account not found');
        if ($amount > moneyValue($account['remaining_balance'])) throw new RuntimeException('Payment cannot exceed remaining balance');
        applyCreditTransaction($pdo, $account, 'Payment', $amount, value($input, 'payment_method', 40) ?: 'Cash', value($input, 'reference', 40), value($input, 'note', 500), value($input, 'payment_date', 10) ?: today());
        $pdo->commit();
        respond(['success' => true]);
    }

    if ($action === 'upload' && $method === 'POST') {
        adminOnly();
        csrf();
        if (empty($_FILES['image']) || $_FILES['image']['error'] !== UPLOAD_ERR_OK) fail('Image upload failed');
        $info = getimagesize($_FILES['image']['tmp_name']);
        $allowed = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
        if (!$info || !isset($allowed[$info['mime']]) || $_FILES['image']['size'] > 5000000) fail('Use JPG, PNG or WEBP under 5MB');
        $name = bin2hex(random_bytes(12)) . '.' . $allowed[$info['mime']];
        $dir = dirname(__DIR__) . '/public/uploads';
        if (!is_dir($dir)) mkdir($dir, 0755, true);
        if (!move_uploaded_file($_FILES['image']['tmp_name'], $dir . '/' . $name)) fail('Could not save image');
        respond(['url' => 'uploads/' . $name]);
    }

    fail('Unknown API action', 404);
} catch (Throwable $error) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    fail($error->getMessage(), 500);
}
