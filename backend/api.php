<?php
declare(strict_types=1);
require __DIR__ . '/config.php';

session_name('sbc_admin');
session_start(['cookie_httponly'=>true,'cookie_samesite'=>'Strict','cookie_secure'=>false]);
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');

$pdo = db();
$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'];
$input = json_decode(file_get_contents('php://input'), true) ?: [];

function respond(mixed $data, int $status = 200): never { http_response_code($status); echo json_encode($data, JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES); exit; }
function fail(string $message, int $status = 400): never { respond(['error'=>$message], $status); }
function adminOnly(): void { if (empty($_SESSION['admin_id'])) fail('Admin login required', 401); }
function csrf(): void { $token=$_SERVER['HTTP_X_CSRF_TOKEN'] ?? ''; if (!$token || !hash_equals($_SESSION['csrf'] ?? '', $token)) fail('Invalid security token', 403); }
function value(array $source, string $key, int $max = 500): string { return mb_substr(trim((string)($source[$key] ?? '')), 0, $max); }

try {
  if ($action === 'catalog' && $method === 'GET') {
    $products=$pdo->query("SELECT p.*,b.name brand_name,c.name category_name FROM products p JOIN brands b ON b.id=p.brand_id JOIN categories c ON c.id=p.category_id WHERE p.active=1 AND b.active=1 ORDER BY b.name,p.created_at DESC")->fetchAll();
    foreach ($products as &$p) { $p['colors']=json_decode($p['colors_json'] ?: '[]',true); unset($p['colors_json'],$p['purchase_price']); }
    respond(['brands'=>$pdo->query("SELECT * FROM brands WHERE active=1 ORDER BY gender,name")->fetchAll(),'categories'=>$pdo->query("SELECT * FROM categories WHERE active=1 ORDER BY gender,name")->fetchAll(),'products'=>$products]);
  }
  if ($action === 'order' && $method === 'POST') {
    if (empty($input['terms_accepted'])) fail('Terms must be accepted');
    $name=value($input,'full_name',160); $phone=value($input,'phone',30); $address=value($input,'address',500); $city=value($input,'city',100); $province=value($input,'province',100);
    if (!$name || !$phone || !$address || !$city || !$province) fail('Name, phone and complete delivery address are required');
    if (!preg_match('/^[0-9+() -]{7,30}$/',$phone)) fail('Invalid phone number');
    $items=$input['items'] ?? []; if (!is_array($items) || !$items) fail('Cart is empty');
    $pdo->beginTransaction();
    $ids=array_map(fn($item)=>(int)($item['product_id'] ?? 0),$items); $marks=implode(',',array_fill(0,count($ids),'?'));
    $q=$pdo->prepare("SELECT p.*,b.name brand_name FROM products p JOIN brands b ON b.id=p.brand_id WHERE p.id IN ($marks) AND p.active=1 FOR UPDATE"); $q->execute($ids); $productMap=[]; foreach($q->fetchAll() as $p)$productMap[(int)$p['id']]=$p;
    $subtotal=0; foreach($items as $item){$id=(int)$item['product_id'];$qty=max(1,min(20,(int)($item['quantity']??1)));if(!isset($productMap[$id]))throw new RuntimeException('A product is unavailable');if((int)$productMap[$id]['stock']<$qty)throw new RuntimeException($productMap[$id]['name'].' has insufficient stock');$subtotal+=(float)$productMap[$id]['sale_price']*$qty;}
    $customer=$pdo->prepare('INSERT INTO customers (full_name,phone,whatsapp,email,address,city,province,postal_code) VALUES (?,?,?,?,?,?,?,?)');
    $customer->execute([$name,$phone,value($input,'whatsapp',30),filter_var(value($input,'email',190),FILTER_VALIDATE_EMAIL) ?: '',$address,$city,$province,value($input,'postal_code',20)]); $customerId=(int)$pdo->lastInsertId();
    $orderNumber='SBC-'.date('Ymd').'-'.strtoupper(bin2hex(random_bytes(3))); $delivery=$subtotal>=5000?0:250; $total=$subtotal+$delivery;
    $order=$pdo->prepare('INSERT INTO orders (order_number,customer_id,subtotal,delivery_fee,total,terms_accepted,notes) VALUES (?,?,?,?,?,?,?)'); $order->execute([$orderNumber,$customerId,$subtotal,$delivery,$total,1,value($input,'notes',500)]); $orderId=(int)$pdo->lastInsertId();
    $insert=$pdo->prepare('INSERT INTO order_items (order_id,product_id,product_name,brand_name,color,quantity,unit_price,purchase_price,line_total) VALUES (?,?,?,?,?,?,?,?,?)'); $stock=$pdo->prepare('UPDATE products SET stock=stock-? WHERE id=?');
    foreach($items as $item){$id=(int)$item['product_id'];$qty=max(1,min(20,(int)$item['quantity']));$p=$productMap[$id];$insert->execute([$orderId,$id,$p['name'],$p['brand_name'],value($item,'color',80),$qty,$p['sale_price'],$p['purchase_price'],$p['sale_price']*$qty]);$stock->execute([$qty,$id]);}
    $pdo->commit(); respond(['success'=>true,'order_number'=>$orderNumber,'total'=>$total],201);
  }
  if ($action === 'login' && $method === 'POST') {
    $q=$pdo->prepare('SELECT * FROM admins WHERE username=?');$q->execute([value($input,'username',80)]);$admin=$q->fetch();
    if(!$admin || !password_verify((string)($input['password']??''),$admin['password_hash']))fail('Invalid username or password',401);
    session_regenerate_id(true);$_SESSION['admin_id']=$admin['id'];$_SESSION['admin_name']=$admin['name'];$_SESSION['csrf']=bin2hex(random_bytes(24));respond(['authenticated'=>true,'name'=>$admin['name'],'csrf'=>$_SESSION['csrf']]);
  }
  if ($action === 'session' && $method === 'GET') respond(['authenticated'=>!empty($_SESSION['admin_id']),'name'=>$_SESSION['admin_name']??'','csrf'=>$_SESSION['csrf']??'']);
  if ($action === 'logout' && $method === 'POST') { adminOnly(); csrf(); session_destroy(); respond(['success'=>true]); }
  if ($action === 'admin-dashboard' && $method === 'GET') {
    adminOnly();
    $period=$_GET['period']??'month';$where=match($period){'day'=>'DATE(o.created_at)=CURDATE()','year'=>'YEAR(o.created_at)=YEAR(CURDATE())',default=>'YEAR(o.created_at)=YEAR(CURDATE()) AND MONTH(o.created_at)=MONTH(CURDATE())'};
    $summary=$pdo->query("SELECT COALESCE(SUM(o.total),0) revenue,COALESCE(SUM((SELECT SUM(oi.purchase_price*oi.quantity) FROM order_items oi WHERE oi.order_id=o.id)),0) product_cost,COUNT(*) orders FROM orders o WHERE $where AND o.status='Delivered'")->fetch();
    $expenseWhere=match($period){'day'=>'expense_date=CURDATE()','year'=>'YEAR(expense_date)=YEAR(CURDATE())',default=>'YEAR(expense_date)=YEAR(CURDATE()) AND MONTH(expense_date)=MONTH(CURDATE())'};
    $expenses=(float)$pdo->query("SELECT COALESCE(SUM(amount),0) FROM expenses WHERE $expenseWhere")->fetchColumn();$summary['expenses']=$expenses;$summary['profit']=(float)$summary['revenue']-(float)$summary['product_cost']-$expenses;
    $daily=$pdo->query("SELECT DATE(o.created_at) day,SUM(o.total) revenue,SUM((SELECT SUM(oi.purchase_price*oi.quantity) FROM order_items oi WHERE oi.order_id=o.id)) product_cost FROM orders o WHERE o.created_at>=DATE_SUB(CURDATE(),INTERVAL 30 DAY) AND o.status='Delivered' GROUP BY DATE(o.created_at) ORDER BY day")->fetchAll();
    $soldItems=$pdo->query("SELECT oi.product_name,oi.brand_name,SUM(oi.quantity) quantity,SUM(oi.line_total) revenue,SUM(oi.purchase_price*oi.quantity) purchase_cost,SUM(oi.line_total-(oi.purchase_price*oi.quantity)) gross_profit FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE o.status='Delivered' GROUP BY oi.product_id,oi.product_name,oi.brand_name ORDER BY quantity DESC")->fetchAll();
    respond(['summary'=>$summary,'daily'=>$daily,'sold_items'=>$soldItems,'customers'=>$pdo->query('SELECT * FROM customers ORDER BY created_at DESC LIMIT 100')->fetchAll(),'orders'=>$pdo->query("SELECT o.*,c.full_name,c.phone FROM orders o JOIN customers c ON c.id=o.customer_id ORDER BY o.created_at DESC LIMIT 100")->fetchAll(),'expenses'=>$pdo->query('SELECT * FROM expenses ORDER BY expense_date DESC,id DESC LIMIT 100')->fetchAll(),'products'=>$pdo->query("SELECT p.*,b.name brand_name,c.name category_name FROM products p JOIN brands b ON b.id=p.brand_id JOIN categories c ON c.id=p.category_id ORDER BY p.updated_at DESC")->fetchAll(),'brands'=>$pdo->query('SELECT * FROM brands ORDER BY gender,name')->fetchAll(),'categories'=>$pdo->query('SELECT * FROM categories ORDER BY gender,name')->fetchAll()]);
  }
  if ($action === 'save-product' && $method === 'POST') {
    adminOnly();csrf();$id=(int)($input['id']??0);$fields=['brand_id','category_id','name','sku','gender','season','description','sale_price','original_price','purchase_price','stock','is_sale','is_new','image_url','active'];$values=array_map(fn($f)=>$input[$f]??'',$fields);
    if($id){$set=implode(',',array_map(fn($f)=>"$f=?",$fields));$q=$pdo->prepare("UPDATE products SET $set WHERE id=?");$values[]=$id;$q->execute($values);}else{$marks=implode(',',array_fill(0,count($fields),'?'));$q=$pdo->prepare('INSERT INTO products ('.implode(',',$fields).") VALUES ($marks)");$q->execute($values);}respond(['success'=>true]);
  }
  if ($action === 'delete-product' && $method === 'POST') { adminOnly();csrf();$q=$pdo->prepare('UPDATE products SET active=0 WHERE id=?');$q->execute([(int)($input['id']??0)]);respond(['success'=>true]); }
  if ($action === 'save-brand' && $method === 'POST') { adminOnly();csrf();$id=(int)($input['id']??0);if($id){$q=$pdo->prepare('UPDATE brands SET name=?,gender=?,description=?,image_url=?,active=? WHERE id=?');$q->execute([value($input,'name',120),value($input,'gender',10),value($input,'description',500),value($input,'image_url',500),(int)($input['active']??1),$id]);}else{$q=$pdo->prepare('INSERT INTO brands (name,gender,description,image_url) VALUES (?,?,?,?)');$q->execute([value($input,'name',120),value($input,'gender',10),value($input,'description',500),value($input,'image_url',500)]);}respond(['success'=>true]); }
  if ($action === 'save-category' && $method === 'POST') { adminOnly();csrf();$id=(int)($input['id']??0);if($id){$q=$pdo->prepare('UPDATE categories SET name=?,gender=?,description=?,active=? WHERE id=?');$q->execute([value($input,'name',120),value($input,'gender',10),value($input,'description',500),(int)($input['active']??1),$id]);}else{$q=$pdo->prepare('INSERT INTO categories (name,gender,description) VALUES (?,?,?)');$q->execute([value($input,'name',120),value($input,'gender',10),value($input,'description',500)]);}respond(['success'=>true]); }
  if ($action === 'delete-brand' && $method === 'POST') { adminOnly();csrf();$q=$pdo->prepare('UPDATE brands SET active=0 WHERE id=?');$q->execute([(int)($input['id']??0)]);respond(['success'=>true]); }
  if ($action === 'delete-category' && $method === 'POST') { adminOnly();csrf();$q=$pdo->prepare('UPDATE categories SET active=0 WHERE id=?');$q->execute([(int)($input['id']??0)]);respond(['success'=>true]); }
  if ($action === 'save-expense' && $method === 'POST') { adminOnly();csrf();$q=$pdo->prepare('INSERT INTO expenses (expense_date,category,amount,note) VALUES (?,?,?,?)');$q->execute([value($input,'expense_date',10),value($input,'category',120),(float)($input['amount']??0),value($input,'note',500)]);respond(['success'=>true]); }
  if ($action === 'order-status' && $method === 'POST') { adminOnly();csrf();$allowed=['Pending','Confirmed','Shipped','Delivered','Cancelled','Returned'];$status=value($input,'status',20);if(!in_array($status,$allowed,true))fail('Invalid status');$q=$pdo->prepare('UPDATE orders SET status=? WHERE id=?');$q->execute([$status,(int)($input['id']??0)]);respond(['success'=>true]); }
  if ($action === 'upload' && $method === 'POST') { adminOnly();csrf();if(empty($_FILES['image'])||$_FILES['image']['error']!==UPLOAD_ERR_OK)fail('Image upload failed');$info=getimagesize($_FILES['image']['tmp_name']);$allowed=['image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp'];if(!$info||!isset($allowed[$info['mime']])||$_FILES['image']['size']>5000000)fail('Use JPG, PNG or WEBP under 5MB');$name=bin2hex(random_bytes(12)).'.'.$allowed[$info['mime']];$dir=dirname(__DIR__).'/public/uploads';if(!is_dir($dir))mkdir($dir,0755,true);if(!move_uploaded_file($_FILES['image']['tmp_name'],$dir.'/'.$name))fail('Could not save image');respond(['url'=>'uploads/'.$name]); }
  fail('Unknown API action',404);
} catch (Throwable $e) { if($pdo->inTransaction())$pdo->rollBack(); fail($e->getMessage(),500); }
