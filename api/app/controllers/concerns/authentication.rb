# Cookie based authentication, modelled on the Rails 8 authentication generator.
module Authentication
  extend ActiveSupport::Concern

  include ActionController::Cookies

  COOKIE_NAME = :qrib_session

  included do
    before_action :require_authentication
  end

  class_methods do
    def allow_unauthenticated_access(**options)
      skip_before_action :require_authentication, **options
    end
  end

  private

  def current_session
    @current_session ||= find_session_by_cookie
  end

  def current_user
    current_session&.user
  end

  def require_authentication
    return if current_user

    render_error status: :unauthorized, code: "unauthenticated", message: "Sign in to continue."
  end

  def find_session_by_cookie
    session_id = cookies.signed[COOKIE_NAME]
    Session.active.where(id: session_id).first if session_id
  end

  def start_session_for(user)
    @current_session = Session.create!(user: user)

    cookies.signed[COOKIE_NAME] = {
      value: @current_session.id.to_s,
      expires: @current_session.expires_at,
      httponly: true,
      same_site: :strict,
      secure: request.ssl?
    }
  end

  def end_session
    current_session&.destroy
    @current_session = nil
    cookies.delete(COOKIE_NAME)
  end
end
