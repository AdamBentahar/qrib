require "rails_helper"

RSpec.describe Question do
  it "needs a title, a content and a location" do
    question = described_class.new

    expect(question).not_to be_valid
    expect(question.errors.attribute_names).to include(:title, :content, :location)
  end

  it "treats a blank title as missing" do
    expect(build(:question, title: "   ")).not_to be_valid
  end

  it "tidies up what people type" do
    question = build(:question, title: "  Where  is it? ", content: "\nLine one\n\nLine two ", place_name: " ")

    expect(question).to have_attributes(
      title: "Where is it?",
      content: "Line one\n\nLine two",
      place_name: nil
    )
  end
end
