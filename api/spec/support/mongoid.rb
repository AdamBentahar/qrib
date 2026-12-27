RSpec.configure do |config|
  config.before(:suite) do
    Rails.application.eager_load!
    Mongoid.purge!
    Mongoid::Tasks::Database.create_indexes
  end

  # Truncating keeps the indexes, which geospatial queries and uniqueness depend on.
  config.before { Mongoid.truncate! }
end
