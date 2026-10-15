const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    // Lab 04: Wishlist reference array (stores Product ObjectIds)
    wishlist: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
      },
    ],
    // Lab 05: Shopping cart array with quantity & Product reference
    cart: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Product',
          required: true,
        },
        quantity: {
          type: Number,
          default: 1,
          min: [1, 'Quantity must be at least 1'],
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

const MongooseCustomer =
  mongoose.models.Customer || mongoose.model('Customer', customerSchema);

// In-Memory fallback store
const memoryCustomers = [];

const generateHexId = () => {
  return Array.from({ length: 24 }, () =>
    Math.floor(Math.random() * 16).toString(16)
  ).join('');
};

const getProductModel = () => {
  return require('./product.model');
};

const Customer = {
  schema: customerSchema,

  findOne(query) {
    if (mongoose.connection.readyState === 1) {
      return MongooseCustomer.findOne(query);
    }
    const email = query.email?.toLowerCase();
    const found = memoryCustomers.find((c) => c.email.toLowerCase() === email);
    let result = found ? found : null;

    return {
      select(fields) {
        if (result && fields === '-password') {
          const { password, ...rest } = result;
          result = rest;
        }
        return this;
      },
      then(resolve, reject) {
        return Promise.resolve(result).then(resolve, reject);
      },
      catch(reject) {
        return Promise.resolve(result).catch(reject);
      },
    };
  },

  findById(id) {
    if (mongoose.connection.readyState === 1) {
      return MongooseCustomer.findById(id);
    }

    const found = memoryCustomers.find((c) => String(c._id) === String(id));
    let doc = found ? found : null;

    // Helper query object to simulate Mongoose chaining (.select, .populate, .then)
    const query = {
      _doc: doc,
      select(fields) {
        if (this._doc && fields === '-password') {
          const { password, ...rest } = this._doc;
          this._doc = rest;
        }
        return this;
      },
      populate(options) {
        if (!this._doc) return this;
        const Product = getProductModel();

        // Handle string or object options
        const path = typeof options === 'string' ? options : options?.path;

        if (path === 'wishlist') {
          // Resolve each product in wishlist
          const populatedList = (this._doc.wishlist || [])
            .map((prodId) => {
              const p = Product.findByIdSync
                ? Product.findByIdSync(prodId)
                : null;
              return p;
            })
            .filter(Boolean);

          this._doc = {
            ...this._doc,
            wishlist: populatedList,
          };
        } else if (path === 'cart.product' || path === 'cart') {
          const populatedCart = (this._doc.cart || [])
            .map((item) => {
              const p = Product.findByIdSync
                ? Product.findByIdSync(item.product)
                : null;
              return {
                ...item,
                product: p || item.product,
              };
            })
            .filter((item) => item.product);

          this._doc = {
            ...this._doc,
            cart: populatedCart,
          };
        }
        return this;
      },
      then(resolve, reject) {
        if (!this._doc) return Promise.resolve(null).then(resolve, reject);

        // Attach save method so doc.save() works in in-memory mode
        const target = this._doc;
        if (!target.save) {
          target.save = async function () {
            const idx = memoryCustomers.findIndex(
              (c) => String(c._id) === String(this._id)
            );
            if (idx !== -1) {
              memoryCustomers[idx] = { ...this };
            }
            return this;
          };
        }

        return Promise.resolve(target).then(resolve, reject);
      },
      catch(reject) {
        return Promise.resolve(this._doc).catch(reject);
      },
    };

    return query;
  },

  async create(data) {
    if (mongoose.connection.readyState === 1) {
      return MongooseCustomer.create(data);
    }
    const newCustomer = {
      _id: generateHexId(),
      wishlist: [],
      cart: [],
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    newCustomer.save = async function () {
      const idx = memoryCustomers.findIndex(
        (c) => String(c._id) === String(this._id)
      );
      if (idx !== -1) {
        memoryCustomers[idx] = { ...this };
      }
      return this;
    };

    memoryCustomers.push(newCustomer);
    return newCustomer;
  },
};

module.exports = Customer;
