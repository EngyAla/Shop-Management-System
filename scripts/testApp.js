require('dotenv').config();
const http = require('http');
const mongoose = require('mongoose');
const app = require('../app');
const connectDB = require('../config/db');

const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Order = require('../models/Order');

// Helper to make HTTP requests and handle cookies/sessions
function makeRequest(server, options, postData = null, cookie = null) {
  return new Promise((resolve, reject) => {
    const port = server.address().port;
    const reqOptions = {
      hostname: '127.0.0.1',
      port: port,
      path: options.path,
      method: options.method || 'GET',
      headers: {
        ...(options.headers || {})
      }
    };

    if (cookie) {
      reqOptions.headers['Cookie'] = cookie;
    }

    if (postData) {
      const dataString = typeof postData === 'string' ? postData : new URLSearchParams(postData).toString();
      reqOptions.headers['Content-Type'] = 'application/x-www-form-urlencoded';
      reqOptions.headers['Content-Length'] = Buffer.byteLength(dataString);
    }

    const req = http.request(reqOptions, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        // Extract set-cookie
        let setCookie = res.headers['set-cookie'];
        let newCookie = cookie;
        if (setCookie) {
          newCookie = setCookie.map((c) => c.split(';')[0]).join('; ');
        }

        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          data: data,
          cookie: newCookie
        });
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (postData) {
      const dataString = typeof postData === 'string' ? postData : new URLSearchParams(postData).toString();
      req.write(dataString);
    }

    req.end();
  });
}

async function runTests() {
  console.log('--- STARTING COMPREHENSIVE SYSTEM VERIFICATION ---');
  await connectDB();

  // Ensure test users have known baseline passwords
  const itemMgrBaseline = await User.findOne({ username: 'item_mgr1' });
  if (itemMgrBaseline) {
    itemMgrBaseline.password = 'Item123!';
    await itemMgrBaseline.save();
  }

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  console.log(`[Test Server] Running on ephemeral port: ${port}`);

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  [PASS] ${message}`);
      passed++;
    } else {
      console.error(`  [FAIL] ${message}`);
      failed++;
    }
  }

  try {
    // 1. Sign In Test: Unauthenticated redirect to /signin
    console.log('\nTest 1: Authentication & Protection');
    const unauthRes = await makeRequest(server, { path: '/dashboard' });
    assert(unauthRes.statusCode === 302 && unauthRes.headers.location === '/signin', 'Unauthenticated request redirected to /signin');

    // Sign in with invalid credentials
    const badLoginRes = await makeRequest(server, { path: '/signin', method: 'POST' }, { username: 'owner', password: 'WrongPassword' });
    assert(badLoginRes.data.includes('Invalid username or password'), 'Invalid credentials rejected with friendly error');

    // Sign in as Deactivated user
    const deactLoginRes = await makeRequest(server, { path: '/signin', method: 'POST' }, { username: 'old_staff', password: 'Old123!' });
    assert(deactLoginRes.data.includes('deactivated'), 'Deactivated user blocked from signing in');

    // Sign in as Owner
    const ownerLogin = await makeRequest(server, { path: '/signin', method: 'POST' }, { username: 'owner', password: 'Owner123!' });
    assert(ownerLogin.statusCode === 302 && ownerLogin.headers.location === '/dashboard', 'Owner successfully signs in');
    const ownerCookie = ownerLogin.cookie;

    // Verify Owner can access dashboard
    const ownerDash = await makeRequest(server, { path: '/dashboard' }, null, ownerCookie);
    assert(ownerDash.statusCode === 200 && ownerDash.data.includes('Shop Dashboard'), 'Owner dashboard renders 200 OK');

    // 2. Sign in as Item Manager
    console.log('\nTest 2: Role Permissions (RBAC)');
    const itemMgrLogin = await makeRequest(server, { path: '/signin', method: 'POST' }, { username: 'item_mgr1', password: 'Item123!' });
    const itemMgrCookie = itemMgrLogin.cookie;

    // Item Manager tries to access /users (Owner only) -> 403
    const itemMgrUsers = await makeRequest(server, { path: '/users' }, null, itemMgrCookie);
    assert(itemMgrUsers.statusCode === 403 && itemMgrUsers.data.includes('403 - Access Forbidden'), 'Item Manager blocked from /users with 403');

    // Item Manager tries to access /reports/orders (Owner only) -> 403
    const itemMgrReports = await makeRequest(server, { path: '/reports/orders' }, null, itemMgrCookie);
    assert(itemMgrReports.statusCode === 403, 'Item Manager blocked from /reports with 403');

    // Sign in as Order Manager
    const orderMgrLogin = await makeRequest(server, { path: '/signin', method: 'POST' }, { username: 'order_mgr1', password: 'Order123!' });
    const orderMgrCookie = orderMgrLogin.cookie;

    // Order Manager tries to create a category -> 403
    const orderMgrNewCat = await makeRequest(server, { path: '/categories/new' }, null, orderMgrCookie);
    assert(orderMgrNewCat.statusCode === 403, 'Order Manager blocked from Category creation with 403');

    // 3. Category Management
    console.log('\nTest 3: Category Management & Synchronization');
    // Create new category as Item Manager
    const uniqueCatName = `TestCat-${Date.now()}`;
    const createCatRes = await makeRequest(server, { path: '/categories', method: 'POST' }, { categoryName: uniqueCatName }, itemMgrCookie);
    assert(createCatRes.statusCode === 302, 'Category created successfully by Item Manager');

    const createdCat = await Category.findOne({ categoryName: uniqueCatName });
    assert(createdCat !== null, 'Category exists in MongoDB');

    // Duplicate category rejection
    const dupCatRes = await makeRequest(server, { path: '/categories', method: 'POST' }, { categoryName: uniqueCatName.toLowerCase() }, itemMgrCookie);
    assert(dupCatRes.data.includes('already exists'), 'Duplicate category name correctly rejected');

    // 4. Product Management
    console.log('\nTest 4: Product Management');
    const newProductRes = await makeRequest(
      server,
      { path: '/products', method: 'POST' },
      {
        productName: 'Automated Test Product',
        price: '49.99',
        categoryID: createdCat._id.toString()
      },
      itemMgrCookie
    );
    assert(newProductRes.statusCode === 302, 'Product created successfully');

    const testProd = await Product.findOne({ productName: 'Automated Test Product' });
    assert(testProd && testProd.price === 49.99, 'Product saved with correct price and embedded category');

    // Rename category and verify synchronization across products
    const updatedCatName = `${uniqueCatName}-Renamed`;
    await makeRequest(server, { path: `/categories/${createdCat._id}`, method: 'POST' }, { categoryName: updatedCatName }, itemMgrCookie);
    const reloadedProd = await Product.findById(testProd._id);
    assert(reloadedProd.category.categoryName === updatedCatName, 'Category name synchronized in Product document upon category rename');

    // 5. Order Creation & Calculation
    console.log('\nTest 5: Order Creation & Server-side Total Calculation');
    const prod1 = await Product.findOne({ isActive: true });
    const orderCreateRes = await makeRequest(
      server,
      { path: '/orders', method: 'POST' },
      {
        customerName: 'Test Customer',
        customerPhone: '+1 (555) 000-1111',
        customerAddress: '123 Verification Lane',
        'productID[]': [prod1._id.toString()],
        'quantity[]': ['3']
      },
      orderMgrCookie
    );
    assert(orderCreateRes.statusCode === 302, 'Order created successfully by Order Manager');

    const createdOrder = await Order.findOne({ 'customer.customerName': 'Test Customer' }).sort({ createdAt: -1 });
    assert(createdOrder !== null, 'Order found in MongoDB');
    assert(createdOrder.currentStatus === 'Pending', 'Initial order status is Pending');
    assert(createdOrder.statusHistory.length === 1 && createdOrder.statusHistory[0].statusName === 'Pending', 'Initial status history recorded');

    const expectedTotal = Math.round(prod1.price * 3 * 100) / 100;
    assert(createdOrder.total === expectedTotal, `Server calculated order total accurately ($${createdOrder.total} vs expected $${expectedTotal})`);
    assert(createdOrder.products[0].piecePrice === prod1.price, 'Price snapshotted in order');

    // 6. Order Status Transitions
    console.log('\nTest 6: Order Status Transitions');
    // Valid transition: Pending -> In Progress
    const statusTrans1 = await makeRequest(
      server,
      { path: `/orders/${createdOrder._id}/status`, method: 'POST' },
      { status: 'In Progress' },
      orderMgrCookie
    );
    assert(statusTrans1.statusCode === 302, 'Transitioned Pending -> In Progress');
    let orderAfterTrans1 = await Order.findById(createdOrder._id);
    assert(orderAfterTrans1.currentStatus === 'In Progress' && orderAfterTrans1.statusHistory.length === 2, 'Status history updated with In Progress');

    // Valid transition: In Progress -> Completed
    const statusTrans2 = await makeRequest(
      server,
      { path: `/orders/${createdOrder._id}/status`, method: 'POST' },
      { status: 'Completed' },
      orderMgrCookie
    );
    assert(statusTrans2.statusCode === 302, 'Transitioned In Progress -> Completed');
    let orderAfterTrans2 = await Order.findById(createdOrder._id);
    assert(orderAfterTrans2.currentStatus === 'Completed' && orderAfterTrans2.statusHistory.length === 3, 'Status history updated with Completed');

    // Invalid transition: Completed -> Pending (must fail)
    const invalidTrans = await makeRequest(
      server,
      { path: `/orders/${createdOrder._id}/status`, method: 'POST' },
      { status: 'Pending' },
      orderMgrCookie
    );
    // Should redirect back to edit-status with flash error
    assert(invalidTrans.statusCode === 302 && invalidTrans.headers.location.includes('/edit-status'), 'Invalid transition from Completed rejected');

    // 7. Order Assignment (Owner only)
    console.log('\nTest 7: Order Assignment');
    const orderMgrUser = await User.findOne({ userRole: 'ORDER_MANAGER', isActive: true });
    const assignRes = await makeRequest(
      server,
      { path: `/orders/${createdOrder._id}/assign`, method: 'POST' },
      { employeeId: orderMgrUser._id.toString() },
      ownerCookie
    );
    assert(assignRes.statusCode === 302, 'Owner successfully assigned order');
    const orderAfterAssign = await Order.findById(createdOrder._id);
    assert(orderAfterAssign.assignedTo.toString() === orderMgrUser._id.toString(), 'Order assignedTo matches selected employee');

    // 8. Reports (Owner only)
    console.log('\nTest 8: Reports Filtering');
    const prodByCategoryReport = await makeRequest(
      server,
      { path: `/reports/products-by-category?categoryId=${createdCat._id}` },
      null,
      ownerCookie
    );
    assert(prodByCategoryReport.statusCode === 200 && prodByCategoryReport.data.includes(updatedCatName), 'Products by category report renders 200 OK');

    const ordersReportRes = await makeRequest(server, { path: '/reports/orders?status=Completed' }, null, ownerCookie);
    assert(ordersReportRes.statusCode === 200 && ordersReportRes.data.includes('Orders Report'), 'Orders report renders 200 OK');

    // 9. Employee Self Password Change
    console.log('\nTest 9: Password Change');
    const passChangeRes = await makeRequest(
      server,
      { path: '/users/change-password', method: 'POST' },
      {
        currentPassword: 'Item123!',
        newPassword: 'NewItemPassword123!',
        confirmPassword: 'NewItemPassword123!'
      },
      itemMgrCookie
    );
    assert(passChangeRes.statusCode === 302 && passChangeRes.headers.location === '/dashboard', 'Password changed successfully');

    // Verify new password works
    const newLoginRes = await makeRequest(
      server,
      { path: '/signin', method: 'POST' },
      { username: 'item_mgr1', password: 'NewItemPassword123!' }
    );
    assert(newLoginRes.statusCode === 302 && newLoginRes.headers.location === '/dashboard', 'Employee can sign in with new password');

    // Reset password back to original so test is repeatable
    const itemUser = await User.findOne({ username: 'item_mgr1' });
    if (itemUser) {
      itemUser.password = 'Item123!';
      await itemUser.save();
    }

    // 10. Protection: Single Active Owner cannot be deactivated
    console.log('\nTest 10: Owner Protection');
    const ownerUserDoc = await User.findOne({ userRole: 'OWNER' });
    const deactOwnerRes = await makeRequest(
      server,
      { path: `/users/${ownerUserDoc._id}/toggle-active`, method: 'POST' },
      {},
      ownerCookie
    );
    assert(deactOwnerRes.statusCode === 302, 'Deactivation attempt processed');
    const reloadedOwner = await User.findById(ownerUserDoc._id);
    assert(reloadedOwner.isActive === true, 'Owner account preserved active; single active Owner cannot deactivate self');

    // Clean up test data
    await Product.findByIdAndDelete(testProd._id);
    await Category.findByIdAndDelete(createdCat._id);
    await Order.findByIdAndDelete(createdOrder._id);

    console.log('\n=======================================================');
    console.log(` VERIFICATION SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log('=======================================================');

    server.close();
    await mongoose.disconnect();

    if (failed > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  } catch (err) {
    console.error('Fatal error during test run:', err);
    server.close();
    await mongoose.disconnect();
    process.exit(1);
  }
}

runTests();
