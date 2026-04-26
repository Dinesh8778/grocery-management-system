// [UTILS] Standard API response helper
const success = (res, data = null, message = 'Success', status = 200) => {
  return res.status(status).json({
    success: true,
    message,
    data,
  });
};

const error = (res, message = 'An error occurred', status = 400, errors = null) => {
  const payload = {
    success: false,
    message,
  };
  if (errors) payload.errors = errors;
  return res.status(status).json(payload);
};

module.exports = { success, error };
