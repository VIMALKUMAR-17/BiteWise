from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import IntegrityError, transaction
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from profiles.models import UserProfile

from .models import User


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("id", "email", "full_name")
        read_only_fields = fields


class RegisterSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=150)
    email = serializers.EmailField(max_length=254)
    password = serializers.CharField(write_only=True, trim_whitespace=False, max_length=128)
    confirm_password = serializers.CharField(write_only=True, trim_whitespace=False, max_length=128)

    def validate_email(self, value):
        value = value.strip().lower()
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return value

    def validate(self, attrs):
        if attrs["password"] != attrs["confirm_password"]:
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})
        # Runs Django's rules: min 8 chars, not too common, not all digits, not like the email/name.
        try:
            validate_password(attrs["password"], user=User(email=attrs["email"], full_name=attrs["full_name"]))
        except DjangoValidationError as exc:
            raise serializers.ValidationError({"password": list(exc.messages)})
        return attrs

    def create(self, validated_data):
        try:
            with transaction.atomic():  # user and empty profile are created together or not at all
                user = User.objects.create_user(
                    email=validated_data["email"],
                    password=validated_data["password"],
                    full_name=validated_data["full_name"],
                )
                UserProfile.objects.create(user=user)
        except IntegrityError:  # two sign-ups with the same email at the same moment
            raise serializers.ValidationError({"email": "An account with this email already exists."})
        return user


class LoginSerializer(TokenObtainPairSerializer):
    """Email + password -> access and refresh tokens plus basic user info.
    One generic error for both 'no such email' and 'wrong password', so the
    login form cannot be used to discover which emails have accounts."""

    default_error_messages = {"no_active_account": "Incorrect email or password."}

    def validate(self, attrs):
        attrs[self.username_field] = str(attrs.get(self.username_field, "")).strip().lower()
        data = super().validate(attrs)
        data["user"] = UserSerializer(self.user).data
        return data


class LogoutSerializer(serializers.Serializer):
    refresh = serializers.CharField()
