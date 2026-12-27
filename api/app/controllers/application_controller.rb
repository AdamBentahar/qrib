class ApplicationController < ActionController::API
  include ErrorRendering
  include Authentication
end
