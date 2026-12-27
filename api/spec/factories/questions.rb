FactoryBot.define do
  factory :question do
    association :author, factory: :user
    title { "Where can I print a document?" }
    content { "I need two pages printed before noon." }
    location { Places::HASSAN_TOWER }
  end

  factory :answer do
    association :author, factory: :user
    question
    content { "There is a copy shop behind the station." }
    distance_m { 300 }
  end
end
