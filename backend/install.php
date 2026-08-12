<?php
declare(strict_types=1);
require __DIR__ . '/config.php';

$server = db(false);
$schema = file_get_contents(__DIR__ . '/schema.sql');
foreach (array_filter(array_map('trim', preg_split('/;\s*(?:\r?\n|$)/', $schema))) as $statement) {
    $server->exec($statement);
}
$pdo = db();

$pdo->beginTransaction();
try {
    $admin = $pdo->prepare('INSERT IGNORE INTO admins (name, username, password_hash) VALUES (?, ?, ?)');
    $admin->execute(['Abid Ali Khan', 'admin', password_hash('ChangeMe123!', PASSWORD_DEFAULT)]);

    $brandRows = [
      ['Nishat Linen','Ladies'],['Khaadi','Ladies'],['Warda','Ladies'],['Sapphire','Ladies'],['Gul Ahmed','Ladies'],['Zara Shahjahan','Ladies'],['Alkaram Studio','Ladies'],['Bonanza Satrangi','Ladies'],
      ['J.','Gents'],['Edenrobe','Gents'],['Gul Ahmed Men','Gents'],['Alkaram Men','Gents'],['Bonanza Satrangi','Gents'],['Cambridge','Gents'],['Charcoal','Gents'],['Diners','Gents']
    ];
    $stmt = $pdo->prepare('INSERT IGNORE INTO brands (name, gender, description, image_url) VALUES (?, ?, ?, ?)');
    foreach ($brandRows as [$name,$gender]) $stmt->execute([$name,$gender,"Original $gender unstitched collection from $name",$gender === 'Ladies' ? 'images/ladies-editorial.png' : 'images/gents-editorial.png']);

    $categoryRows = [['Lawn','Ladies'],['Linen','Ladies'],['Khaddar','Ladies'],['Cotton','Ladies'],['Wash & Wear','Gents'],['Cotton','Gents'],['Khaddar','Gents'],['Karandi','Gents']];
    $stmt = $pdo->prepare('INSERT IGNORE INTO categories (name, gender, description) VALUES (?, ?, ?)');
    foreach ($categoryRows as [$name,$gender]) $stmt->execute([$name,$gender,"$name unstitched fabrics"]);

    $seed = [
      ['Sapphire','Lawn','Botanical Lawn — 3 Piece','SBC-L-001','Ladies','Summer',3290,4690,2400,12,1,0,'images/fabric-sage.png'],
      ['Khaadi','Lawn','Ivory Bloom Lawn — 3 Piece','SBC-L-002','Ladies','Summer',2850,4250,2050,10,1,0,'images/fabric-plum.png'],
      ['Nishat Linen','Lawn','Garden Mist Lawn — 3 Piece','SBC-L-003','Ladies','Summer',2990,4490,2180,15,0,1,'images/fabric-sage.png'],
      ['Gul Ahmed','Lawn','Floral Air Lawn — 3 Piece','SBC-L-004','Ladies','Summer',2890,4350,2100,9,1,0,'images/fabric-plum.png'],
      ['Alkaram Studio','Linen','Embroidered Linen — 3 Piece','SBC-L-005','Ladies','Winter',2990,4450,2200,8,0,1,'images/ladies-editorial.png'],
      ['Warda','Khaddar','Velvet Bloom Khaddar — 3 Piece','SBC-L-006','Ladies','Winter',3390,4890,2480,7,1,0,'images/fabric-plum.png'],
      ['Zara Shahjahan','Linen','Ivory Winter Linen — 3 Piece','SBC-L-007','Ladies','Winter',3790,5190,2850,6,0,1,'images/ladies-editorial.png'],
      ['Gul Ahmed','Khaddar','Classic Winter Khaddar — 3 Piece','SBC-L-008','Ladies','Winter',3090,4690,2280,8,1,0,'images/fabric-sage.png'],
      ['J.','Wash & Wear','Executive Wash & Wear','SBC-G-001','Gents','Summer',2990,4590,2190,14,1,0,'images/fabric-gents.png'],
      ['Cambridge','Cotton','Air Cotton Unstitched','SBC-G-002','Gents','Summer',2790,4190,2020,11,0,1,'images/fabric-gents.png'],
      ['Diners','Wash & Wear','Summer Wash & Wear','SBC-G-003','Gents','Summer',2590,3890,1890,9,1,0,'images/gents-editorial.png'],
      ['Gul Ahmed Men','Cotton','Summer Breeze Cotton','SBC-G-004','Gents','Summer',2890,4290,2090,13,0,1,'images/fabric-gents.png'],
      ['Edenrobe','Karandi','Premium Cotton Unstitched','SBC-G-005','Gents','Winter',2690,3990,1950,10,0,1,'images/fabric-gents.png'],
      ['Bonanza Satrangi','Khaddar','Classic Khaddar — 2 Piece','SBC-G-006','Gents','Winter',2890,4290,2090,8,1,0,'images/gents-editorial.png'],
      ['Charcoal','Karandi','Winter Karandi Unstitched','SBC-G-007','Gents','Winter',3190,4590,2350,7,0,1,'images/fabric-gents.png'],
      ['Alkaram Men','Wash & Wear','Executive Winter Wash & Wear','SBC-G-008','Gents','Winter',2990,4490,2180,8,1,0,'images/gents-editorial.png']
    ];
    $brandId = $pdo->prepare('SELECT id FROM brands WHERE name=? AND gender=?');
    $categoryId = $pdo->prepare('SELECT id FROM categories WHERE name=? AND gender=?');
    $product = $pdo->prepare('INSERT IGNORE INTO products (brand_id, category_id, name, sku, gender, season, description, sale_price, original_price, purchase_price, stock, is_sale, is_new, image_url, colors_json) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
    foreach ($seed as $row) {
      [$brand,$category,$name,$sku,$gender,$season,$sale,$original,$purchase,$stock,$isSale,$isNew,$image] = $row;
      $brandId->execute([$brand,$gender]); $bid=(int)$brandId->fetchColumn();
      $categoryId->execute([$category,$gender]); $cid=(int)$categoryId->fetchColumn();
      $colors = $gender === 'Ladies' ? [['name'=>'Sage','hex'=>'#9eaa8e'],['name'=>'Ivory','hex'=>'#e9e1d3'],['name'=>'Plum','hex'=>'#6b284f']] : [['name'=>'Charcoal','hex'=>'#34363a'],['name'=>'Midnight','hex'=>'#17202a'],['name'=>'Bottle Green','hex'=>'#173f35']];
      $product->execute([$bid,$cid,$name,$sku,$gender,$season,'Premium original branded unstitched fabric.',$sale,$original,$purchase,$stock,$isSale,$isNew,$image,json_encode($colors)]);
    }
    $pdo->commit();
    echo "Installed successfully\nAdmin username: admin\nTemporary password: ChangeMe123!\n";
} catch (Throwable $e) {
    $pdo->rollBack();
    throw $e;
}
