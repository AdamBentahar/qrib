FactoryBot.define do
  factory :question do
    association :author, factory: :user
    title { "Where can I print a document?" }
    content { "I need two pages printed before noon." }
    location { Places::HASSAN_TOWER }
  end
end
