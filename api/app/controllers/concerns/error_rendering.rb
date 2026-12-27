# Gives every failure the same JSON shape: { error: { code, message, details } }.
module ErrorRendering
  extend ActiveSupport::Concern

  MONGODB_DUPLICATE_KEY = 11_000

  included do
    rescue_from Mongoid::Errors::Validations, with: :render_invalid_document
    rescue_from Mongoid::Errors::DocumentNotFound, with: :render_not_found
    rescue_from Mongo::Error::OperationFailure, with: :render_operation_failure
    rescue_from ActionController::BadRequest,
                ActionController::ParameterMissing,
                ActionDispatch::Http::Parameters::ParseError,
                with: :render_bad_request
  end

  private

  def render_error(status:, code:, message:, details: {})
    render json: { error: { code: code, message: message, details: details } }, status: status
  end

  def render_invalid_document(exception)
    render_error status: :unprocessable_content,
                 code: "invalid",
                 message: "Some fields need your attention.",
                 details: exception.document.errors.to_hash(true)
  end

  # Two simultaneous requests can both pass a uniqueness validation. The unique index stops the
  # second one, and trying again gives the usual validation error.
  def render_operation_failure(exception)
    raise exception unless exception.code == MONGODB_DUPLICATE_KEY

    render_error status: :conflict, code: "conflict", message: "This was just saved. Try again."
  end

  def render_not_found
    render_error status: :not_found, code: "not_found", message: "This page or item does not exist."
  end

  def render_bad_request
    render_error status: :bad_request, code: "bad_request", message: "The request is malformed."
  end

  def render_too_many_requests
    render_error status: :too_many_requests,
                 code: "too_many_requests",
                 message: "Too many attempts. Wait a few minutes, then try again."
  end
end
