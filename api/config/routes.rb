Rails.application.routes.draw do
  get "up" => "rails/health#show", as: :rails_health_check

  namespace :api do
    namespace :v1 do
      resource :registration, only: :create
      resource :session, only: %i[show create destroy]
      resource :settings, only: :show

      resources :questions, only: %i[index show create] do
        resources :answers, only: %i[index create]
        # PUT likes and DELETE unlikes: both can be repeated without side effects.
        resource :like, only: %i[update destroy]
      end

      resources :favorites, only: :index
    end
  end
end
