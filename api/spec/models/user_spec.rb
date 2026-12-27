require "rails_helper"

RSpec.describe User do
  describe "validations" do
    it "accepts an email and a password" do
      expect(build(:user, name: nil)).to be_valid
    end

    it "rejects a malformed email" do
      user = build(:user, email: "not-an-email")

      expect(user).not_to be_valid
      expect(user.errors[:email]).to contain_exactly("is invalid")
    end

    it "rejects an email that is already taken, whatever its case" do
      create(:user, email: "amine@example.com")

      expect(build(:user, email: " Amine@Example.com ")).not_to be_valid
    end

    it "rejects a short password" do
      expect(build(:user, password: "short")).not_to be_valid
    end
  end

  describe ".authenticate" do
    let!(:user) { create(:user, email: "amine@example.com", password: "correct horse") }

    it "finds the user whatever the case of the email" do
      expect(described_class.authenticate(email: "AMINE@example.com", password: "correct horse")).to eq(user)
    end

    it "returns nil for a wrong password" do
      expect(described_class.authenticate(email: user.email, password: "wrong horse")).to be_nil
    end

    it "returns nil for an unknown email" do
      expect(described_class.authenticate(email: "nobody@example.com", password: "correct horse")).to be_nil
    end
  end

  describe "#public_name" do
    it "is the name the user chose" do
      expect(build(:user, name: "  Amine   B. ").public_name).to eq("Amine B.")
    end

    it "never reveals the email of a user without a name" do
      user = build(:user, name: "", email: "amine@example.com")

      expect(user.public_name).to eq("Neighbour #{user.id.to_s.last(4)}")
    end
  end
end
