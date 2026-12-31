const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
    },
    items: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Product',
          required: true,
        },
        name: {
          type: String,
          required: true,
        },
        price: {
          type: Number,
          required: true,
        },
        quantity: {
          type: Number,
          required: true,
          min: 1,
        },
        image: {
          type: String,
        },
      },
    ],
    shippingAddress: {
      fullName: { type: String, required: true },
      phone: { type: String, required: true },
      addressLine1: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      pincode: { type: String, required: true },
    },
    totalAmount: {
      type: Number,
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['PENDING', 'PAID', 'FAILED'],
      default: 'PENDING',
    },
    status: {
      type: String,
      enum: ['PENDING_PAYMENT', 'PLACED', 'CONFIRMED', 'SHIPPED', 'DELIVERED'],
      default: 'PENDING_PAYMENT',
    },
    razorpayOrderId: {
      type: String,
    },
    razorpayPaymentId: {
      type: String,
    },
  },
  { timestamps: true }
);

const MongooseOrder =
  mongoose.models.Order || mongoose.model('Order', orderSchema);

let memoryOrders = [];

const generateHexId = () => {
  return Array.from({ length: 24 }, () =>
    Math.floor(Math.random() * 16).toString(16)
  ).join('');
};

const wrapOrderDoc = (doc) => {
  if (!doc) return null;
  const wrapped = { ...doc };
  wrapped.save = async function () {
    const idx = memoryOrders.findIndex(
      (o) => String(o._id) === String(this._id)
    );
    if (idx !== -1) {
      memoryOrders[idx] = { ...this };
    }
    return this;
  };
  return wrapped;
};

const Order = {
  schema: orderSchema,

  async create(data) {
    if (mongoose.connection.readyState === 1) {
      return MongooseOrder.create(data);
    }
    const newOrder = wrapOrderDoc({
      _id: generateHexId(),
      status: 'PENDING_PAYMENT',
      paymentStatus: 'PENDING',
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    memoryOrders.unshift(newOrder);
    return newOrder;
  },

  find(filter = {}) {
    if (mongoose.connection.readyState === 1) {
      return MongooseOrder.find(filter);
    }

    let results = [...memoryOrders];
    if (filter.user) {
      const targetUser = String(filter.user);
      results = results.filter((o) => String(o.user) === targetUser);
    }

    const query = {
      _results: results.map(wrapOrderDoc),
      sort(criteria) {
        return this;
      },
      then(resolve, reject) {
        return Promise.resolve(this._results).then(resolve, reject);
      },
    };
    return query;
  },

  async findById(id) {
    if (mongoose.connection.readyState === 1) {
      return MongooseOrder.findById(id);
    }
    const found = memoryOrders.find((o) => String(o._id) === String(id));
    return wrapOrderDoc(found);
  },

  async findOneAndUpdate(filter, update, options) {
    if (mongoose.connection.readyState === 1) {
      return MongooseOrder.findOneAndUpdate(filter, update, options);
    }
    const order = memoryOrders.find(row =>
      Object.entries(filter).every(([key, value]) => String(row[key]) === String(value))
    );
    if (!order) return null;
    Object.assign(order, update.$set, { updatedAt: new Date() });
    return wrapOrderDoc(order);
  },

  async findOne(query) {
    if (mongoose.connection.readyState === 1) {
      return MongooseOrder.findOne(query);
    }
    const found = memoryOrders.find((o) => {
      for (const [key, val] of Object.entries(query)) {
        if (String(o[key]) !== String(val)) return false;
      }
      return true;
    });
    return wrapOrderDoc(found);
  },
};

module.exports = Order;
