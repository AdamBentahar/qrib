Rails.application.routes.draw do
  get "up" => "rails/health#show", as: :rails_health_check

  namespace :api do
    namespace :v1 do
      resource :registration, only: :create
      resource :session, only: %i[show create destroy]

      resources :questions, only: %i[index show create] do
        resources :answers, only: %i[index create]
      end
    end
  end
end
